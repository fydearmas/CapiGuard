import { christmasRibbon, refreshSeasonalIcon, seasonalIconAlarm, seasonalIconSetting } from "./seasonal-icons.js";
import {
  changeResourceException, changeScriptBlock, changeScriptBlocks, changeSitePause, changeVisitPause, clearSitePauses, endVisitPause, isPrivacyLevel, isScriptBlockRule,
  pagePolicy, protectionReady, readProtection, reconcileProtection, REGIONAL_FILTER, resumePausedSite, setGlobalProtection,
  setPrivacyLevel, setRegionalProtection, setSiteLevel
} from "./protection.js";
import { tierRuleMatch } from "./level-rules.js";
import { cleanLink } from "../utils/clean-url.js";
import { LocalizedError } from "../utils/i18n.js";
import { getReputation } from "./reputation.js";
import { elementRuleId, parseElementSelector, siteElements, validElementRule, withSiteElement, withoutSiteElement } from "./saved-elements.js";
import { expireCookies, getSiteCookies, summarizeCookies } from "./site-cookies.js";

const POPUP = chrome.runtime.getURL("popup/popup.html");
const OPTIONS = chrome.runtime.getURL("options/options.html");
const NETWORK_FILTERS = ["tracker_rules", "easylist", "easyprivacy", REGIONAL_FILTER, "privacy_medium", "privacy_severe", "adguard_tracking", "custom_scripts"];
const documentWrites = new Map();
const automaticSamples = new Map();
const sampleBudgetKey = "activity:automaticSamples";
const cosmeticExceptionsKey = "cosmeticExceptions";
const maxCosmeticExceptions = 250;
let sampleBudget = Promise.resolve();
let policyChange = Promise.resolve();
let regionalCosmetics;

function reconcileOnStart() {
  void protectionReady.catch(() => {});
}

chrome.runtime.onInstalled.addListener(reconcileOnStart);
chrome.runtime.onStartup.addListener(reconcileOnStart);

function updateToolbarIcon() {
  void refreshSeasonalIcon().catch(error => console.warn("CapiGuard toolbar icon:", error.message));
}

chrome.runtime.onInstalled.addListener(updateToolbarIcon);
chrome.runtime.onStartup.addListener(updateToolbarIcon);
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === seasonalIconAlarm) updateToolbarIcon();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[seasonalIconSetting]) updateToolbarIcon();
});
updateToolbarIcon();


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

async function currentSite(expected, pinnedTabId) {
  let tab;
  const tabId = expected?.tabId ?? pinnedTabId;
  if (Number.isInteger(tabId)) {
    tab = await chrome.tabs.get(tabId).catch(() => null);
  } else {
    const window = await chrome.windows.getLastFocused({ windowTypes: ["normal"] }).catch(() => null);
    if (Number.isInteger(window?.id)) {
      [tab] = await chrome.tabs.query({ active: true, windowId: window.id });
    }
  }
  const site = tab && (tab.active || pinnedTabId === tab.id) ? await getDocument(tab.id) : null;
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
    const manualHidden = Number.isSafeInteger(message.manualHidden) ? Math.max(0, Math.min(message.manualHidden, 50)) : 0;
    const temporaryHidden = Number.isSafeInteger(message.temporaryHidden)
      ? Math.max(0, Math.min(message.temporaryHidden, manualHidden, 25)) : 0;
    await chrome.storage.session.set({
      [key]: { ...current, detections: [...unique.values()], hidden, manualHidden, temporaryHidden }
    });
    return { ok: true };
  });
}

function reserveAutomaticSample() {
  const attempt = sampleBudget.catch(() => {}).then(async () => {
    const now = Date.now();
    const interval = chrome.declarativeNetRequest.GETMATCHEDRULES_QUOTA_INTERVAL * 60_000;
    const limit = chrome.declarativeNetRequest.MAX_GETMATCHEDRULES_CALLS_PER_INTERVAL - 2;
    const { [sampleBudgetKey]: saved = [] } = await chrome.storage.session.get(sampleBudgetKey);
    const recent = saved.filter(time => time > now - interval);
    if (recent.length >= limit) return false;
    await chrome.storage.session.set({ [sampleBudgetKey]: [...recent, now] });
    return true;
  });
  sampleBudget = attempt;
  return attempt;
}

function sampleBlocksAutomatically(site, record) {
  const key = site.documentId;
  if (!automaticSamples.has(key)) {
    const work = countBlocks(site, record, "automatic").finally(() => automaticSamples.delete(key));
    automaticSamples.set(key, work);
  }
  return automaticSamples.get(key);
}

async function countBlocks(site, record, sample) {
  if (!sample) {
    return { sources: record?.blockSources ?? null, stale: Boolean(record?.blockCountStale) };
  }
  let sources;
  try {
    if (sample === "automatic" && !await reserveAutomaticSample()) throw new Error("Automatic activity quota");
    // Chromium resets tracked matches on a main-frame commit. Requests from the new
    // navigation can start before the commit timestamp, so avoid a time cutoff here.
    const { rulesMatchedInfo } = await chrome.declarativeNetRequest.getMatchedRules({ tabId: site.tabId });
    sources = Object.fromEntries(NETWORK_FILTERS.map((id) => [id, 0]));
    for (const { rule } of rulesMatchedInfo) {
      const source = rule.rulesetId === "_dynamic"
        ? (isScriptBlockRule(rule.ruleId) ? "custom_scripts" : tierRuleMatch(rule.ruleId))
        : rule.ruleId < 1000000 ? rule.rulesetId : null;
      if (source && Object.hasOwn(sources, source)) sources[source]++;
    }
  } catch {
    const previous = await readDocument(site);
    await saveBlockCount(site, previous?.blockSources ?? null, true);
    return { sources: previous?.blockSources ?? null, stale: Boolean(previous?.blockSources) };
  }

  await saveBlockCount(site, sources, false);
  return { sources, stale: false };
}

async function saveBlockCount(site, sources, stale) {
  if (!sources) return;
  await writeDocument(site.tabId, async () => {
    if ((await getDocument(site.tabId))?.documentId !== site.documentId) return;
    const key = recordKey(site.tabId);
    const record = (await chrome.storage.session.get(key))[key];
    if (record && record.documentId !== site.documentId) return;
    const previous = record?.blockSources;
    if (Boolean(record?.blockCountStale) === stale &&
        NETWORK_FILTERS.every(id => previous?.[id] === sources[id])) return;
    await chrome.storage.session.set({
      [key]: { ...(record ?? emptyDocument(site.documentId)), blockSources: sources, blockCountStale: stale }
    });
  }).catch(() => {});
}

async function pageActivity(site, sample, filtering, cosmeticEnabled) {
  const record = await readDocument(site);
  const { sources: blockSources, stale: blockCountStale } = sample === "automatic"
    ? await sampleBlocksAutomatically(site, record) : await countBlocks(site, record, sample);
  return {
    blockSources, blockCountStale,
    blocked: blockSources ? Object.values(blockSources).reduce((total, count) => total + count, 0) : null,
    detections: filtering ? (record?.detections ?? []) : [],
    hidden: cosmeticEnabled ? (record?.hidden ?? 0) : 0,
    manualHidden: cosmeticEnabled ? (record?.manualHidden ?? 0) : 0,
    temporaryHidden: cosmeticEnabled ? (record?.temporaryHidden ?? 0) : 0
  };
}

async function siteSummary(site, protection, { sample = true, includeCookies = true } = {}) {
  const host = site.url.hostname.replace(/\.$/, "");
  const policy = pagePolicy(protection, host, site.tabId);
  const exceptions = await readCosmeticExceptions();
  const cosmeticPaused = exceptions.includes(host);
  const [activity, reputation, cookies, savedRules] = await Promise.all([
    pageActivity(site, sample, policy.enabled, policy.enabled && !cosmeticPaused),
    getReputation(site.url),
    includeCookies ? getSiteCookies(site.tabId, site.url).catch(() => null) : null,
    readSavedElements().then(saved => siteElements(saved, host))
  ]);
  if ((await getDocument(site.tabId))?.documentId !== site.documentId) throw new LocalizedError("errorPageChanged");
  return {
    tabId: site.tabId, documentId: site.documentId, host,
    pause: policy.pause, visitPaused: policy.visitPaused, filtering: policy.enabled, cosmeticPaused,
    level: policy.level, levelOverride: policy.override, cleanLinkAvailable: cleanLink(site.url) !== null,
    resourceExceptions: protection.exceptions.filter(rule => rule.tabId === site.tabId && rule.host === host)
      .map(({ domain }) => domain),
    ...activity,
    origin: site.url.origin,
    scriptBlocks: protection.scriptBlocks.filter(rule => rule.origin === site.url.origin).map(rule => rule.path),
    savedElements: savedRules.map(elementRuleId),
    reputation,
    cookies: cookies ? summarizeCookies(cookies, protection.classifyCookies) : null
  };
}

async function loadRegionalCosmetics() {
  const response = await fetch(chrome.runtime.getURL("rules/adguard-es-pt/cosmetic.json"));
  if (!response.ok) throw new Error("No se pudo leer el filtro visual regional.");
  return response.json();
}

async function readSavedElements() {
  const { savedElements } = await chrome.storage.local.get("savedElements");
  return savedElements && typeof savedElements === "object" ? savedElements : {};
}

async function readCosmeticExceptions() {
  const { [cosmeticExceptionsKey]: value } = await chrome.storage.local.get(cosmeticExceptionsKey);
  return Array.isArray(value) ? value.filter(host => typeof host === "string").slice(0, maxCosmeticExceptions) : [];
}

async function contentPolicy(protection, host, tabId, saved, exceptions) {
  const { enabled } = pagePolicy(protection, host, tabId);
  const hostname = host.replace(/\.$/, "");
  const cosmeticEnabled = enabled && !(exceptions ?? await readCosmeticExceptions()).includes(hostname);
  if (!cosmeticEnabled) return { enabled, cosmeticEnabled };
  const savedRules = siteElements(saved ?? await readSavedElements(), host.replace(/\.$/, ""));
  const base = { enabled, cosmeticEnabled, savedRules };
  if (!protection.regionalEnabled) return base;

  const data = await (regionalCosmetics ??= loadRegionalCosmetics()).catch(() => {
    regionalCosmetics = undefined;
    return null;
  });
  if (!data) return base;
  const labels = host.replace(/\.$/, "").split(".");
  const scopes = labels.slice(0, Math.max(1, labels.length - 1)).map((_, index) => labels.slice(index).join("."));
  if (data.skipAll.includes("*") || scopes.some((scope) => data.skipAll.includes(scope))) return base;
  const excluded = new Set(["*", ...scopes].flatMap((scope) =>
    Object.hasOwn(data.exceptions, scope) ? data.exceptions[scope] : []));
  const regionalSelectors = [...new Set(scopes.flatMap((scope) =>
    Object.hasOwn(data.domains, scope) ? data.domains[scope] : []))].filter((selector) => !excluded.has(selector));
  return { ...base, regionalSelectors };
}

async function readDocumentRuleStatus(site) {
  let timeout;
  try {
    return await Promise.race([
      chrome.tabs.sendMessage(site.tabId, { action: "content:ruleStatus" }, { documentId: site.documentId }),
      new Promise(resolve => { timeout = setTimeout(() => resolve(null), 1000); })
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function updateContentPolicy(changedHost) {
  const [protection, saved, exceptions, tabs] = await Promise.all([
    readProtection(), readSavedElements(), readCosmeticExceptions(), chrome.tabs.query({ url: ["https://*/*", "http://*/*"] })
  ]);
  await Promise.allSettled(tabs.map(async (tab) => {
    const site = await getDocument(tab.id);
    if (!site || (changedHost && site.url.hostname.replace(/\.$/, "") !== changedHost)) return;
    const policy = await contentPolicy(protection, site.url.hostname, site.tabId, saved, exceptions);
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

async function saveElementForSite(site, rule) {
  const host = site.url.hostname.replace(/\.$/, "");
  const policy = await contentPolicy(await readProtection(), host, site.tabId);
  if (!policy.cosmeticEnabled) throw new LocalizedError("pickerUnavailable");
  const saved = await readSavedElements();
  const next = withSiteElement(saved, host, { tag: rule.tag, kind: rule.kind, value: rule.value });
  if (!next) throw new LocalizedError("pickerSaveLimit");
  if (next !== saved) {
    await chrome.storage.local.set({ savedElements: next });
    await updateContentPolicy(host);
  }
  return { ok: true, rules: siteElements(next, host) };
}

function rememberElement(sender, rule) {
  if (!validElementRule(rule)) throw new LocalizedError("pickerSaveUnavailable");
  return queuePolicyChange(async () => {
    const site = await getDocument(sender.tab.id);
    if (site?.documentId !== sender.documentId) throw new LocalizedError("errorPageChanged");
    return saveElementForSite(site, rule);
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

const reloadModes = new Set(["page", "visit", "site"]);

async function pauseSiteFromPopup(expected, paused, reload = false) {
  let reloaded = false;
  await changePolicy(async () => {
    const site = await currentSite(expected);
    await changeSitePause(site.url.hostname, paused);
    if (!reload || paused || (await getDocument(site.tabId))?.documentId !== site.documentId) return;
    reloaded = await chrome.tabs.reload(site.tabId).then(() => true, () => false);
  });
  return { ok: true, reloaded };
}

function reloadProtectedPage(expected, pinnedTabId) {
  return queuePolicyChange(async () => {
    await currentSite(expected, pinnedTabId);
    // Restore rules from saved preferences before the new document starts requesting scripts.
    await reconcileProtection();
    const site = await currentSite(expected, pinnedTabId);
    await chrome.tabs.reload(site.tabId, { bypassCache: true });
  });
}

async function openReloadWindow(expected, mode) {
  const site = await currentSite(expected);
  const tab = await chrome.tabs.get(site.tabId);
  const owner = await chrome.windows.get(tab.windowId);
  const url = new URL(POPUP);
  url.search = new URLSearchParams({
    tab: String(site.tabId), document: site.documentId, reload: mode === "page" ? "observe" : mode
  }).toString();
  const width = 450;
  const height = Math.max(450, Math.min(720, (owner.height ?? 780) - 112));
  const position = Number.isInteger(owner.left) && Number.isInteger(owner.top) && Number.isInteger(owner.width)
    ? { left: owner.left + Math.max(0, owner.width - width - 24), top: owner.top + 75 } : {};
  if (mode === "page") await reloadProtectedPage(expected);
  await chrome.windows.create({
    url: url.href, type: "popup", width, height, ...position,
    ...(tab.incognito ? { incognito: true } : {})
  });
  return { ok: true };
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
    if (message.action === "content:saveElement") return rememberElement(sender, message.rule);
    return { ok: false };
  }

  const popup = sender.url?.split("?")[0] === POPUP ? new URL(sender.url) : null;
  if (!popup && sender.url !== OPTIONS) return { ok: false };
  const pinned = popup?.searchParams.has("tab") ? Number(popup.searchParams.get("tab")) : undefined;
  switch (message.action) {
    case "ui:seasonalRibbon":
      return { ok: true, ...await christmasRibbon(Boolean(popup)) };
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

  if (!popup) return { ok: false };
  switch (message.action) {
    case "popup:get": {
      const [site, protection] = await Promise.all([currentSite(undefined, pinned), readProtection()]);
      return { ok: true, protection, site: site ? await siteSummary(site, protection, { sample: message.cached !== true }) : null };
    }
    case "popup:openReloadWindow":
      if (pinned !== undefined || !reloadModes.has(message.mode)) return { ok: false };
      return openReloadWindow(assertDocument(message.expected), message.mode);
    case "popup:reload": {
      const expected = assertDocument(message.expected);
      if (expected.tabId !== pinned || !reloadModes.has(message.mode)) return { ok: false };
      if (message.mode === "visit") {
        await troubleshootSite(expected);
        return { ok: true, reloaded: true };
      }
      if (message.mode === "site") return pauseSiteFromPopup(expected, false, true);
      await reloadProtectedPage(expected, pinned);
      return { ok: true, reloaded: true };
    }
    case "popup:reloadProgress": {
      const expected = assertDocument(message.expected);
      if (expected.tabId !== pinned) return { ok: false };
      const tab = await chrome.tabs.get(expected.tabId).catch(() => null);
      if (!tab) throw new LocalizedError("errorPageChanged");
      const site = await getDocument(tab.id);
      const loading = tab.status === "loading";
      if (site?.documentId === expected.documentId || (!site && loading)) {
        return { ok: true, pending: true };
      }
      const sample = message.sample === true ? "automatic" : false;
      try {
        if (site?.documentId && site.documentId === message.knownDocumentId &&
            typeof message.filtering === "boolean" && typeof message.cosmeticEnabled === "boolean") {
          const activity = await pageActivity(site, sample, message.filtering, message.cosmeticEnabled);
          if ((await getDocument(tab.id))?.documentId !== site.documentId) return { ok: true, pending: true };
          return { ok: true, loading, activity };
        }
        const protection = await readProtection();
        return { ok: true, loading, protection,
          site: site ? await siteSummary(site, protection, { sample, includeCookies: false }) : null };
      } catch (error) {
        if (error instanceof LocalizedError && error.message === "errorPageChanged") return { ok: true, pending: true };
        throw error;
      }
    }
    case "popup:ruleStatus": {
      const site = await currentSite(assertDocument(message.expected), pinned);
      const [protection, saved, receiver] = await Promise.all([
        readProtection(),
        readSavedElements(),
        readDocumentRuleStatus(site)
      ]);
      await currentSite(message.expected, pinned);
      const scripts = protection.scriptBlocks.filter(rule => rule.origin === site.url.origin);
      return {
        ok: true, installedScripts: scripts.filter(rule => rule.registered).length, savedScripts: scripts.length,
        savedSelectors: siteElements(saved, site.url.hostname.replace(/\.$/, "")).length,
        receivedSelectors: receiver?.configured ?? null, appliedSelectors: receiver?.saved ?? null,
        cosmeticEnabled: receiver?.cosmeticEnabled ?? null
      };
    }
    case "popup:saveSiteRules": {
      const expected = assertDocument(message.expected);
      const rule = parseElementSelector(message.selector);
      if (message.selector && !rule) throw new LocalizedError("elementSelectorInvalid");
      return queuePolicyChange(async () => {
        const site = await currentSite(expected, pinned);
        const host = site.url.hostname.replace(/\.$/, "");
        const preferences = {};
        if (rule) {
          const policy = await contentPolicy(await readProtection(), host, site.tabId);
          if (!policy.cosmeticEnabled) throw new LocalizedError("pickerUnavailable");
          const savedElements = withSiteElement(await readSavedElements(), host, rule);
          if (!savedElements) throw new LocalizedError("pickerSaveLimit");
          preferences.savedElements = savedElements;
        }
        await currentSite(expected, pinned);
        await changeScriptBlocks(site.url.origin, message.paths, true, preferences);
        if (rule) await updateContentPolicy(host);
        return { ok: true };
      });
    }
    case "popup:scriptBlock": {
      if (typeof message.blocked !== "boolean" || typeof message.path !== "string") return { ok: false };
      const expected = assertDocument(message.expected);
      return queuePolicyChange(async () => {
        const { url } = await currentSite(expected, pinned);
        await changeScriptBlock(url.origin, message.path.trim(), message.blocked);
        return { ok: true };
      });
    }
    case "popup:cosmeticPause": {
      if (typeof message.paused !== "boolean") return { ok: false };
      const expected = assertDocument(message.expected);
      return queuePolicyChange(async () => {
        const { url } = await currentSite(expected, pinned);
        const host = url.hostname.replace(/\.$/, "");
        const exceptions = new Set(await readCosmeticExceptions());
        if (message.paused) {
          if (!exceptions.has(host) && exceptions.size >= maxCosmeticExceptions) throw new LocalizedError("cosmeticPauseLimit");
          exceptions.add(host);
        } else {
          exceptions.delete(host);
        }
        await chrome.storage.local.set({ [cosmeticExceptionsKey]: [...exceptions] });
        await updateContentPolicy(host);
        return { ok: true };
      });
    }
    case "popup:cleanLink": {
      const site = await currentSite(assertDocument(message.expected));
      return { ok: true, url: cleanLink(site.url) };
    }
    case "popup:saveElementSelector": {
      const expected = assertDocument(message.expected);
      const rule = parseElementSelector(message.selector);
      if (!rule) throw new LocalizedError("elementSelectorInvalid");
      return queuePolicyChange(async () => saveElementForSite(await currentSite(expected, pinned), rule));
    }
    case "popup:forgetElement": {
      const expected = assertDocument(message.expected);
      if (typeof message.id !== "string") return { ok: false };
      return queuePolicyChange(async () => {
        const site = await currentSite(expected, pinned);
        const host = site.url.hostname.replace(/\.$/, "");
        const saved = await readSavedElements();
        await chrome.storage.local.set({ savedElements: withoutSiteElement(saved, host, message.id) });
        await updateContentPolicy(host);
        return { ok: true };
      });
    }
    case "popup:pickerStart":
    case "popup:pickerRestore": {
      const site = await currentSite(assertDocument(message.expected), pinned);
      const policy = pagePolicy(await readProtection(), site.url.hostname, site.tabId);
      if (!policy.enabled) throw new LocalizedError("pickerUnavailable");
      const start = message.action === "popup:pickerStart";
      const labels = message.labels;
      const remember = start && message.remember === true;
      const keys = remember ? ["help", "cancel", "preview", "confirm", "unavailable", "limit"] : ["help", "cancel"];
      if (start && !keys.every(key =>
        typeof labels?.[key] === "string" && labels[key].length > 0 && labels[key].length <= 200)) return { ok: false };
      const result = await chrome.tabs.sendMessage(site.tabId, {
        action: start ? "content:pickerStart" : "content:pickerRestore", labels, remember
      }, { documentId: site.documentId }).catch(() => null);
      if (!result) throw new LocalizedError("pickerUnavailable");
      return result;
    }
    case "popup:siteLevel": {
      const expected = assertDocument(message.expected);
      if (message.level !== null && !isPrivacyLevel(message.level)) return { ok: false };
      await changePolicy(async () => {
        const site = await currentSite(expected, pinned);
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
    case "popup:sitePause":
      if (typeof message.paused !== "boolean") return { ok: false };
      return pauseSiteFromPopup(assertDocument(message.expected), message.paused);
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
