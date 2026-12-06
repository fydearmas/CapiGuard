import {
  changeResourceException, changeSitePause, changeVisitPause, clearSitePauses, endVisitPause, isPrivacyLevel,
  pagePolicy, protectionReady, readProtection, REGIONAL_FILTER, resumePausedSite, setGlobalProtection,
  setPrivacyLevel, setRegionalProtection, setSiteLevel
} from "./protection.js";
import { tierRuleMatch } from "./level-rules.js";
import { cleanLink } from "../utils/clean-url.js";
import { LocalizedError } from "../utils/i18n.js";
import { getReputation } from "./reputation.js";
import { expireCookies, getSiteCookies, summarizeCookies } from "./site-cookies.js";

const POPUP = chrome.runtime.getURL("popup/popup.html");
const OPTIONS = chrome.runtime.getURL("options/options.html");
const NETWORK_FILTERS = ["tracker_rules", "easylist", "easyprivacy", REGIONAL_FILTER, "privacy_medium", "privacy_severe", "adguard_tracking"];
const documentWrites = new Map();
let policyChange = Promise.resolve();
let regionalCosmetics;

function reconcileOnStart() {
  void protectionReady.catch(() => {});
}

chrome.runtime.onInstalled.addListener(reconcileOnStart);
chrome.runtime.onStartup.addListener(reconcileOnStart);

function webUrl(value) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

const recordKey = (tabId) => "document:" + tabId;
const emptyDocument = (documentId) => ({ documentId, detections: [], hidden: 0 });

function writeDocument(tabId, update) {
  const work = (documentWrites.get(tabId) ?? Promise.resolve()).catch(() => {}).then(update);
  documentWrites.set(tabId, work);
  const cleanup = () => {
    if (documentWrites.get(tabId) === work) documentWrites.delete(tabId);
  };
  work.then(cleanup, cleanup);
  return work;
}

chrome.webNavigation.onCommitted.addListener(({ tabId, frameId, documentId, url }) => {
  if (frameId !== 0) return;
  void queuePolicyChange(() => endVisitPause(tabId, webUrl(url)?.hostname)).catch(() => {});
  const key = recordKey(tabId);
  void writeDocument(tabId, () => webUrl(url)
    ? chrome.storage.session.set({ [key]: emptyDocument(documentId) })
    : chrome.storage.session.remove(key)).catch(() => {});
});

chrome.tabs.onRemoved.addListener((tabId) => {
  void queuePolicyChange(() => endVisitPause(tabId)).catch(() => {});
  void writeDocument(tabId, () => chrome.storage.session.remove(recordKey(tabId))).catch(() => {});
});

async function getDocument(tabId) {
  const frame = await chrome.webNavigation.getFrame({ tabId, frameId: 0 }).catch(() => null);
  const url = webUrl(frame?.url);
  return url && frame.documentId ? { tabId, documentId: frame.documentId, url } : null;
}

async function currentSite(expected) {
  let tab;
  if (expected) {
    tab = await chrome.tabs.get(expected.tabId).catch(() => null);
  } else {
    const window = await chrome.windows.getLastFocused({ windowTypes: ["normal"] }).catch(() => null);
    if (Number.isInteger(window?.id)) {
      [tab] = await chrome.tabs.query({ active: true, windowId: window.id });
    }
  }
  const site = tab?.active ? await getDocument(tab.id) : null;
  if (expected && (site?.tabId !== expected.tabId || site?.documentId !== expected.documentId)) {
    throw new LocalizedError("errorPageChangedRetry");
  }
  return site;
}

async function readDocument(site) {
  const key = recordKey(site.tabId);
  await documentWrites.get(site.tabId)?.catch(() => {});
  const record = (await chrome.storage.session.get(key))[key];
  return record?.documentId === site.documentId ? record : null;
}

async function reportContent(sender, message) {
  const tabId = sender.tab.id;
  const site = await getDocument(tabId);
  if (!site || site.documentId !== sender.documentId) return { ok: false };
  if (!pagePolicy(await readProtection(), site.url.hostname, site.tabId).enabled) return { ok: true };

  return writeDocument(tabId, async () => {
    const key = recordKey(tabId);
    const record = (await chrome.storage.session.get(key))[key];
    if (record && record.documentId !== site.documentId) return { ok: false };
    const current = record ?? emptyDocument(site.documentId);
    const unique = new Map(current.detections.map((item) => [item.name, item]));
    const supplied = Array.isArray(message.detections) ? message.detections.slice(0, 100) : [];
    for (const item of supplied) {
      if (typeof item?.name !== "string" || typeof item?.category !== "string") continue;
      const name = item.name.trim().slice(0, 80);
      const category = item.category.trim().slice(0, 50);
      if (!name || !category || (!unique.has(name) && unique.size >= 100)) continue;
      const domains = Array.isArray(item.domains)
        ? item.domains.slice(0, 8).filter((domain) => typeof domain === "string" && /^[a-z0-9.-]{1,253}$/.test(domain))
        : [];
      const previous = unique.get(name)?.domains ?? [];
      unique.set(name, { name, category, domains: [...new Set([...previous, ...domains])].slice(0, 8) });
    }
    const hidden = Number.isSafeInteger(message.hidden) ? Math.max(0, Math.min(message.hidden, 10000)) : current.hidden;
    const manualHidden = Number.isSafeInteger(message.manualHidden) ? Math.max(0, Math.min(message.manualHidden, 25)) : 0;
    await chrome.storage.session.set({ [key]: { ...current, detections: [...unique.values()], hidden, manualHidden } });
    return { ok: true };
  });
}

async function countBlocks(site) {
  let sources;
  try {
    // Chromium associates matches for a tab ID with its current document.
    const { rulesMatchedInfo } = await chrome.declarativeNetRequest.getMatchedRules({ tabId: site.tabId });
    sources = Object.fromEntries(NETWORK_FILTERS.map((id) => [id, 0]));
    for (const { rule } of rulesMatchedInfo) {
      const source = rule.rulesetId === "_dynamic" ? tierRuleMatch(rule.ruleId)
        : rule.ruleId < 1000000 ? rule.rulesetId : null;
      if (source && Object.hasOwn(sources, source)) sources[source]++;
    }
  } catch {
    const last = (await readDocument(site))?.blockSources ?? null;
    return { sources: last, stale: last !== null };
  }

  await writeDocument(site.tabId, async () => {
    if ((await getDocument(site.tabId))?.documentId !== site.documentId) return;
    const key = recordKey(site.tabId);
    const record = (await chrome.storage.session.get(key))[key];
    if (record && record.documentId !== site.documentId) return;
    const previous = record?.blockSources;
    if (NETWORK_FILTERS.every(id => previous?.[id] === sources[id])) return;
    await chrome.storage.session.set({ [key]: { ...(record ?? emptyDocument(site.documentId)), blockSources: sources } });
  }).catch(() => {});
  return { sources, stale: false };
}

async function siteSummary(site, protection) {
  const record = await readDocument(site);
  const policy = pagePolicy(protection, site.url.hostname, site.tabId);
  const [{ sources: blockSources, stale: blockCountStale }, reputation, cookies] = await Promise.all([
    countBlocks(site),
    getReputation(site.url),
    getSiteCookies(site.tabId, site.url).catch(() => null)
  ]);
  const current = await getDocument(site.tabId);
  if (current?.documentId !== site.documentId) throw new LocalizedError("errorPageChanged");
  return {
    tabId: site.tabId, documentId: site.documentId, host: site.url.hostname.replace(/\.$/, ""),
    pause: policy.pause, visitPaused: policy.visitPaused, filtering: policy.enabled, blockSources, blockCountStale,
    level: policy.level, levelOverride: policy.override, cleanLinkAvailable: cleanLink(site.url) !== null,
    blocked: blockSources ? Object.values(blockSources).reduce((total, count) => total + count, 0) : null,
    resourceExceptions: protection.exceptions.filter(({ tabId, host }) =>
      tabId === site.tabId && host === site.url.hostname.replace(/\.$/, "")).map(({ domain }) => domain),
    detections: record?.detections ?? [],
    hidden: policy.enabled ? (record?.hidden ?? 0) : 0,
    manualHidden: policy.enabled ? (record?.manualHidden ?? 0) : 0,
    reputation,
    cookies: cookies ? summarizeCookies(cookies, protection.classifyCookies) : null
  };
}

async function loadRegionalCosmetics() {
  const response = await fetch(chrome.runtime.getURL("rules/adguard-es-pt/cosmetic.json"));
  if (!response.ok) throw new Error("No se pudo leer el filtro visual regional.");
  return response.json();
}

async function contentPolicy(protection, host, tabId) {
  const { enabled } = pagePolicy(protection, host, tabId);
  if (!enabled || !protection.regionalEnabled) return { enabled };

  const data = await (regionalCosmetics ??= loadRegionalCosmetics()).catch(() => {
    regionalCosmetics = undefined;
    return null;
  });
  if (!data) return { enabled };
  const labels = host.replace(/\.$/, "").split(".");
  const scopes = labels.slice(0, Math.max(1, labels.length - 1)).map((_, index) => labels.slice(index).join("."));
  if (data.skipAll.includes("*") || scopes.some((scope) => data.skipAll.includes(scope))) return { enabled };
  const excluded = new Set(["*", ...scopes].flatMap((scope) =>
    Object.hasOwn(data.exceptions, scope) ? data.exceptions[scope] : []));
  const regionalSelectors = [...new Set(scopes.flatMap((scope) =>
    Object.hasOwn(data.domains, scope) ? data.domains[scope] : []))].filter((selector) => !excluded.has(selector));
  return { enabled, regionalSelectors };
}

async function updateContentPolicy() {
  const protection = await readProtection();
  const tabs = await chrome.tabs.query({ url: ["https://*/*", "http://*/*"] });
  await Promise.allSettled(tabs.map(async (tab) => {
    const site = await getDocument(tab.id);
    if (!site) return;
    const policy = await contentPolicy(protection, site.url.hostname, site.tabId);
    // A frozen tab may not receive the update until it wakes up.
    void chrome.tabs.sendMessage(tab.id, { action: "content:policy", ...policy }, { documentId: site.documentId }).catch(() => {});
  }));
}

function queuePolicyChange(apply) {
  policyChange = policyChange.catch(() => {}).then(apply);
  return policyChange;
}

function changePolicy(apply) {
  return queuePolicyChange(async () => {
    await apply();
    await updateContentPolicy();
  });
}

async function troubleshootSite(expected) {
  return queuePolicyChange(async () => {
    const site = await currentSite(expected);
    const protection = await readProtection();
    const policy = pagePolicy(protection, site.url.hostname, site.tabId);
    if (!protection.enabled || policy.pause) {
      throw new LocalizedError("errorAlreadyPaused");
    }
    await changeVisitPause(site.tabId, site.url.hostname, !policy.visitPaused);
    try {
      await currentSite(expected);
      await chrome.tabs.reload(site.tabId);
    } catch (error) {
      await changeVisitPause(site.tabId, site.url.hostname, policy.visitPaused);
      throw error;
    }
    return { ok: true, paused: !policy.visitPaused };
  });
}

async function clearCookies(message) {
  const site = await currentSite(message.expected);
  const before = await getSiteCookies(site.tabId, site.url);
  if (message.id != null && !before.has(message.id)) {
    throw new LocalizedError("errorCookieGone");
  }
  const selected = message.id == null ? before : new Map([[message.id, before.get(message.id)]]);
  await currentSite(message.expected);
  await expireCookies([...selected.values()]);
  const after = await getSiteCookies(site.tabId, site.url);
  const remaining = [...selected.keys()].filter((id) => after.has(id)).length;
  return { ok: true, removed: selected.size - remaining, remaining };
}

function assertDocument(expected) {
  if (!Number.isInteger(expected?.tabId) || typeof expected?.documentId !== "string") {
    throw new LocalizedError("errorOpenSite");
  }
  return expected;
}

async function handle(message, sender) {
  if (sender.id !== chrome.runtime.id || typeof message?.action !== "string") return { ok: false };

  if (message.action.startsWith("content:")) {
    const url = webUrl(sender.url);
    if (!url || !sender.tab || sender.frameId !== 0 || !sender.documentId) return { ok: false };
    if (message.action === "content:getPolicy") {
      return { ok: true, ...await contentPolicy(await readProtection(), url.hostname, sender.tab.id) };
    }
    if (message.action === "content:report") return reportContent(sender, message);
    return { ok: false };
  }

  if (sender.url !== POPUP && sender.url !== OPTIONS) return { ok: false };
  switch (message.action) {
    case "settings:get":
      return { ok: true, protection: await readProtection() };
    case "settings:global":
      if (typeof message.enabled !== "boolean") return { ok: false };
      await changePolicy(() => setGlobalProtection(message.enabled));
      return { ok: true, protection: await readProtection() };
    case "settings:level":
      if (sender.url !== OPTIONS || !isPrivacyLevel(message.level)) return { ok: false };
      await changePolicy(() => setPrivacyLevel(message.level));
      return { ok: true, protection: await readProtection() };
    case "settings:regional":
      if (sender.url !== OPTIONS || typeof message.enabled !== "boolean") return { ok: false };
      await changePolicy(() => setRegionalProtection(message.enabled));
      return { ok: true, protection: await readProtection() };
    case "settings:classification":
      if (sender.url !== OPTIONS || typeof message.enabled !== "boolean") return { ok: false };
      await chrome.storage.local.set({ classifyCookies: message.enabled });
      return { ok: true };
    case "settings:resumeSite":
      if (sender.url !== OPTIONS || typeof message.domain !== "string") return { ok: false };
      await changePolicy(() => resumePausedSite(message.domain));
      return { ok: true, protection: await readProtection() };
    case "settings:resetSiteLevel":
      if (sender.url !== OPTIONS || typeof message.domain !== "string") return { ok: false };
      await changePolicy(() => setSiteLevel(message.domain, null));
      return { ok: true, protection: await readProtection() };
    case "settings:resetPauses":
      if (sender.url !== OPTIONS) return { ok: false };
      await changePolicy(clearSitePauses);
      return { ok: true, protection: await readProtection() };
  }

  if (sender.url !== POPUP) return { ok: false };
  switch (message.action) {
    case "popup:get": {
      const [site, protection] = await Promise.all([currentSite(), readProtection()]);
      return { ok: true, protection, site: site ? await siteSummary(site, protection) : null };
    }
    case "popup:cleanLink": {
      const site = await currentSite(assertDocument(message.expected));
      return { ok: true, url: cleanLink(site.url) };
    }
    case "popup:pickerStart":
    case "popup:pickerRestore": {
      const site = await currentSite(assertDocument(message.expected));
      const policy = pagePolicy(await readProtection(), site.url.hostname, site.tabId);
      if (!policy.enabled) throw new LocalizedError("pickerUnavailable");
      const start = message.action === "popup:pickerStart";
      const labels = message.labels;
      if (start && ![labels?.help, labels?.cancel].every(label =>
        typeof label === "string" && label.length > 0 && label.length <= 200)) return { ok: false };
      const result = await chrome.tabs.sendMessage(site.tabId, {
        action: start ? "content:pickerStart" : "content:pickerRestore", labels
      }, { documentId: site.documentId }).catch(() => null);
      if (!result) throw new LocalizedError("pickerUnavailable");
      return result;
    }
    case "popup:siteLevel": {
      const expected = assertDocument(message.expected);
      if (message.level !== null && !isPrivacyLevel(message.level)) return { ok: false };
      await changePolicy(async () => {
        const site = await currentSite(expected);
        await setSiteLevel(site.url.hostname, message.level);
      });
      return { ok: true };
    }
    case "popup:resourceException": {
      const expected = assertDocument(message.expected);
      if (typeof message.domain !== "string" || typeof message.allow !== "boolean") return { ok: false };
      return queuePolicyChange(async () => {
        const site = await currentSite(expected);
        const protection = await readProtection();
        const policy = pagePolicy(protection, site.url.hostname, site.tabId);
        if (message.allow && (policy.level !== "severe" || !policy.enabled)) {
          throw new LocalizedError("resourceRequiresSevere");
        }
        await changeResourceException(site.tabId, site.url.hostname, message.domain, message.allow);
        return { ok: true };
      });
    }
    case "popup:troubleshoot":
      return troubleshootSite(assertDocument(message.expected));
    case "popup:sitePause": {
      const expected = assertDocument(message.expected);
      if (typeof message.paused !== "boolean") return { ok: false };
      let reloaded = false;
      await changePolicy(async () => {
        const site = await currentSite(expected);
        await changeSitePause(site.url.hostname, message.paused);
        if (message.reload !== true || message.paused) return;
        if ((await getDocument(site.tabId))?.documentId !== site.documentId) return;
        reloaded = await chrome.tabs.reload(site.tabId).then(() => true, () => false);
      });
      return { ok: true, reloaded };
    }
    case "popup:clearCookies":
      assertDocument(message.expected);
      if (message.id != null && typeof message.id !== "string") return { ok: false };
      return clearCookies(message);
    default:
      return { ok: false };
  }
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  handle(message, sender).then(reply, (error) => reply({
    ok: false,
    errorKey: error instanceof LocalizedError ? error.message : "errorAction"
  }));
  return true;
});
