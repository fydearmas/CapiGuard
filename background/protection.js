import { LocalizedError } from "../utils/i18n.js";
import { isTierRule, overriddenLevel, scopedTierRules } from "./level-rules.js";
import { syncScriptlets } from "./scriptlets.js";

// Scriptlets follow protection, pauses and the regional filter. A failure must not undo the rule change.
const refreshScriptlets = () => syncScriptlets().catch(() => {});

const FILTERS = ["tracker_rules", "easylist", "easyprivacy", "reputation"];
export const REGIONAL_FILTER = "adguard_es_pt";
const LEVELS = new Set(["moderate", "medium", "severe"]);
const STATIC_FILTERS = [...FILTERS, REGIONAL_FILTER];
const PROTECTION_KEYS = ["protectionEnabled", "regionalEnabled", "privacyLevel", "siteLevels", "scriptBlocks"];
const MAX_SITE_LEVELS = 100;
const MAX_SCRIPT_BLOCKS = 100;
const MAX_SCRIPT_BLOCKS_PER_ORIGIN = 12;
const FIRST_SCRIPT_RULE_ID = 2100001;
export const isScriptBlockRule = id => id >= FIRST_SCRIPT_RULE_ID && id < FIRST_SCRIPT_RULE_ID + MAX_SCRIPT_BLOCKS;
const VISIT_PAUSE_PRIORITY = 1000;
const RESOURCE_EXCEPTION_PRIORITY = 2;
const MAX_RESOURCE_EXCEPTIONS = 12;
const SITE_ALLOW_ID = 1000001;
const SITE_NAVIGATION_ID = 1000002;
const SITE_IDS = [SITE_ALLOW_ID, SITE_NAVIGATION_ID];
const MAX_PAUSED_SITES = 1000;

const dnr = chrome.declarativeNetRequest;

export const protectionReady = initialize();

async function initialize() {
  await chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
  const previous = await chrome.storage.local.get([...PROTECTION_KEYS, "classifyCookies"]);
  // Elimina credenciales y datos de versiones anteriores al actualizar.
  await chrome.storage.local.remove([
    "geminiApiKey", "enableAI", "blockedTrackers", "detectedTrackers", "networkBlocks", "showPrivacyScore"
  ]);
  await applySettings(previous).catch(() => {});
  await refreshScriptlets();
  return previous.classifyCookies !== false;
}

export function isPrivacyLevel(level) {
  return LEVELS.has(level);
}

function preferredLevel(settings) {
  return isPrivacyLevel(settings.privacyLevel) ? settings.privacyLevel : "moderate";
}

function requiredRulesets(settings) {
  if (settings.protectionEnabled === false) return [];
  const desired = [...FILTERS];
  if (settings.regionalEnabled === true) desired.push(REGIONAL_FILTER);
  return desired;
}

async function setRulesEnabled(settings) {
  const existing = await dnr.getEnabledRulesets();
  const desired = requiredRulesets(settings);
  const enableRulesetIds = desired.filter((id) => !existing.includes(id));
  const disableRulesetIds = STATIC_FILTERS.filter((id) => existing.includes(id) && !desired.includes(id));
  if (enableRulesetIds.length || disableRulesetIds.length) {
    await dnr.updateEnabledRulesets({ enableRulesetIds, disableRulesetIds });
  }
}

function storedSiteLevels(settings) {
  return Object.fromEntries(Object.entries(settings.siteLevels ?? {}).filter(([domain, level]) =>
    isPrivacyLevel(level) && siteDomain(domain) === domain).slice(0, MAX_SITE_LEVELS));
}

function scriptOrigin(value) {
  try {
    const url = new URL(value);
    return url.origin === value && ["http:", "https:"].includes(url.protocol) && siteDomain(url.hostname)
      ? url : null;
  } catch {
    return null;
  }
}

function validScriptPath(path) {
  return typeof path === "string" && path.length <= 180 &&
    /^\/(?:[a-z0-9_.~-]+\/)*[a-z0-9_.~-]+\.m?js$/i.test(path) &&
    !path.split("/").some(part => part === "." || part === "..");
}

function storedScriptBlocks(settings) {
  if (!Array.isArray(settings.scriptBlocks)) return [];
  return settings.scriptBlocks.filter(block => scriptOrigin(block?.origin) && validScriptPath(block.path))
    .slice(0, MAX_SCRIPT_BLOCKS);
}

const escapeRegex = value => value.replaceAll(".", "\\.");

function desiredDynamicRules(settings) {
  if (settings.protectionEnabled === false) return [];
  const scripts = storedScriptBlocks(settings).map(({ origin, path }, index) => {
    const host = scriptOrigin(origin).hostname;
    return {
      id: FIRST_SCRIPT_RULE_ID + index, priority: 20, action: { type: "block" },
      condition: {
        topDomains: [host], initiatorDomains: [host], requestDomains: [host],
        domainType: "firstParty", resourceTypes: ["script"],
        regexFilter: "^" + escapeRegex(origin + path) + "(?:[?]|$)",
        isUrlFilterCaseSensitive: true
      }
    };
  });
  return [...scopedTierRules(preferredLevel(settings), storedSiteLevels(settings)), ...scripts];
}

const isManagedRule = id => isTierRule(id) || isScriptBlockRule(id);

function sameRules(currentRules, desired) {
  if (currentRules.length !== desired.length) return false;
  const existing = new Map(currentRules.map(rule => [rule.id, rule]));
  return desired.every(rule => {
    const current = existing.get(rule.id);
    return current?.priority === rule.priority && sameRuleFields(current.action, rule.action) &&
      sameRuleFields(current.condition, rule.condition) &&
      ["topDomains", "excludedTopDomains", "requestDomains", "excludedRequestDomains", "initiatorDomains"].every(key =>
        sameRuleFields(current.condition[key], rule.condition[key]));
  });
}

function sameRuleFields(actual, expected) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length && expected.every((value, i) => value === actual[i]);
  }
  if (expected !== null && typeof expected === "object") {
    return actual != null && Object.entries(expected).every(([key, value]) => sameRuleFields(actual[key], value));
  }
  return actual === expected;
}

async function applySettings(settings) {
  const current = (await dnr.getDynamicRules()).filter(({ id }) => isManagedRule(id));
  const desired = desiredDynamicRules(settings);
  const changed = !sameRules(current, desired);
  if (changed) await dnr.updateDynamicRules({ removeRuleIds: current.map(({ id }) => id), addRules: desired });
  try {
    await setRulesEnabled(settings);
  } catch (error) {
    if (changed) await dnr.updateDynamicRules({ removeRuleIds: desired.map(({ id }) => id), addRules: current });
    throw error;
  }
}

export async function reconcileProtection() {
  await protectionReady;
  await applySettings(await chrome.storage.local.get(PROTECTION_KEYS));
}

export async function readProtection() {
  const classifyCookies = await protectionReady;
  const [rulesets, rules, visitRules, settings] = await Promise.all([
    dnr.getEnabledRulesets(),
    dnr.getDynamicRules(),
    dnr.getSessionRules(),
    chrome.storage.local.get([...PROTECTION_KEYS, "classifyCookies"])
  ]);
  const expected = requiredRulesets(settings);
  const privacyLevel = preferredLevel(settings);
  const desired = desiredDynamicRules(settings);
  const managedRulesPresent = sameRules(rules.filter(({ id }) => isManagedRule(id)), desired);
  const registeredScripts = new Map(rules.filter(({ id }) => isScriptBlockRule(id)).map(rule => [rule.id, rule]));
  const expectedScripts = new Map(desired.filter(({ id }) => isScriptBlockRule(id)).map(rule => [rule.id, rule]));
  const scriptBlocks = storedScriptBlocks(settings);
  return {
    enabled: FILTERS.every((id) => rulesets.includes(id)),
    privacyLevel,
    privacyLevelPreferred: privacyLevel,
    siteLevels: storedSiteLevels(settings),
    scriptBlocks: scriptBlocks.map((block, index) => {
      const id = FIRST_SCRIPT_RULE_ID + index;
      const registered = registeredScripts.get(id);
      const expectedRule = expectedScripts.get(id);
      return { ...block, registered: Boolean(registered && expectedRule && sameRules([registered], [expectedRule])) };
    }),
    regionalEnabled: rulesets.includes(REGIONAL_FILTER),
    regionalPreferred: settings.regionalEnabled === true,
    partial: !managedRulesPresent || STATIC_FILTERS.some((id) => rulesets.includes(id) !== expected.includes(id)),
    pausedSites: rules.find(({ id }) => id === SITE_ALLOW_ID)?.condition.topDomains ?? [],
    visits: visitRules.filter(({ priority }) => priority === VISIT_PAUSE_PRIORITY)
      .map(({ condition }) => ({ tabId: condition.tabIds[0], host: condition.topDomains[0] })),
    exceptions: visitRules.filter(({ priority }) => priority === RESOURCE_EXCEPTION_PRIORITY)
      .map(({ condition }) => ({
        tabId: condition.tabIds[0], host: condition.topDomains[0], domain: condition.requestDomains[0]
      })),
    classifyCookies: settings.classifyCookies ?? classifyCookies
  };
}

async function saveRuleSettings(change) {
  await protectionReady;
  const previous = await chrome.storage.local.get(PROTECTION_KEYS);
  await applySettings({ ...previous, ...change });
  try {
    await chrome.storage.local.set(change);
  } catch (error) {
    await applySettings(previous);
    throw error;
  } finally {
    await refreshScriptlets();
  }
}

export function setGlobalProtection(enabled) {
  return saveRuleSettings({ protectionEnabled: enabled });
}

export function setRegionalProtection(enabled) {
  return saveRuleSettings({ regionalEnabled: enabled });
}

export function setPrivacyLevel(privacyLevel) {
  return saveRuleSettings({ privacyLevel });
}

export async function setSiteLevel(host, level) {
  const domain = siteDomain(host);
  if (!domain) throw new LocalizedError("errorSiteLevelDomain");
  const sites = storedSiteLevels(await chrome.storage.local.get("siteLevels"));
  if (level === null) delete sites[domain];
  else Object.defineProperty(sites, domain, { value: level, enumerable: true, configurable: true });
  if (Object.keys(sites).length > MAX_SITE_LEVELS) throw new LocalizedError("errorSiteLevelLimit");
  await saveRuleSettings({ siteLevels: sites });
}

export function changeScriptBlock(origin, path, blocked) {
  return changeScriptBlocks(origin, [path], blocked);
}

export async function changeScriptBlocks(origin, paths, blocked, preferences = {}) {
  if (!scriptOrigin(origin) || !Array.isArray(paths) || !paths.length ||
      paths.length > MAX_SCRIPT_BLOCKS_PER_ORIGIN || !paths.every(validScriptPath)) {
    throw new LocalizedError("scriptBlockInvalid");
  }
  const current = storedScriptBlocks(await chrome.storage.local.get("scriptBlocks"));
  const requested = new Set(paths);
  const existing = new Set(current.filter(rule => rule.origin === origin).map(rule => rule.path));
  const additions = [...requested].filter(path => !existing.has(path)).map(path => ({ origin, path }));
  const scriptBlocks = blocked ? [...current, ...additions]
    : current.filter(rule => rule.origin !== origin || !requested.has(rule.path));
  if (scriptBlocks.length > MAX_SCRIPT_BLOCKS ||
      scriptBlocks.filter(rule => rule.origin === origin).length > MAX_SCRIPT_BLOCKS_PER_ORIGIN) {
    throw new LocalizedError("scriptBlockLimit");
  }
  if (scriptBlocks.length !== current.length || Object.keys(preferences).length) {
    await saveRuleSettings({ ...preferences, scriptBlocks });
  }
}

function siteDomain(value) {
  const domain = normalizeHost(value);
  return domain.length <= 253 && /^[a-z0-9.-]+$/.test(domain) &&
    domain.split(".").every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    ? domain : null;
}

function domainMatches(host, domain) {
  const normalizedHost = host.replace(/\.$/, "");
  return normalizedHost === domain || normalizedHost.endsWith("." + domain);
}

export function pagePolicy(protection, host, tabId) {
  const pause = protection.pausedSites.find((domain) => domainMatches(host, domain));
  const visitPaused = protection.visits.some((visit) => visit.tabId === tabId && visit.host === normalizeHost(host));
  const override = overriddenLevel(protection.siteLevels, normalizeHost(host));
  return {
    enabled: protection.enabled && !pause && !visitPaused, pause: pause ?? null, visitPaused,
    level: override?.level ?? protection.privacyLevel, override
  };
}

function normalizeHost(host) {
  return host.replace(/\.$/, "");
}

function allocateSessionId(rules) {
  const used = new Set(rules.map(({ id }) => id));
  let id = 1;
  while (used.has(id)) id++;
  return id;
}

export async function changeVisitPause(tabId, host, paused) {
  const rules = await dnr.getSessionRules();
  const current = rules.find(({ priority, condition }) =>
    priority === VISIT_PAUSE_PRIORITY && condition.tabIds[0] === tabId);
  const addRules = paused ? [{
    id: current?.id ?? allocateSessionId(rules), priority: VISIT_PAUSE_PRIORITY, action: { type: "allow" },
    condition: { tabIds: [tabId], topDomains: [normalizeHost(host)], excludedResourceTypes: ["main_frame"] }
  }] : [];
  if (current || paused) await dnr.updateSessionRules({ removeRuleIds: current ? [current.id] : [], addRules });
  await refreshScriptlets();
}

function destinationDomain(value) {
  const domain = normalizeHost(value.trim().toLowerCase());
  return domain.length <= 253 && domain.split(".").length > 1 &&
    domain.split(".").every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))
    ? domain : null;
}

export async function changeResourceException(tabId, host, value, allow) {
  const domain = destinationDomain(value);
  if (!domain) throw new LocalizedError("invalidResourceDomain");
  host = normalizeHost(host);
  const rules = await dnr.getSessionRules();
  const exceptions = rules.filter(({ priority, condition }) =>
    priority === RESOURCE_EXCEPTION_PRIORITY && condition.tabIds[0] === tabId && condition.topDomains[0] === host);
  const existing = exceptions.find(({ condition }) => condition.requestDomains[0] === domain);
  if (!allow) {
    if (existing) await dnr.updateSessionRules({ removeRuleIds: [existing.id] });
    return;
  }
  if (existing) return;
  if (exceptions.length >= MAX_RESOURCE_EXCEPTIONS) throw new LocalizedError("resourceLimit");
  await dnr.updateSessionRules({ addRules: [{
    id: allocateSessionId(rules), priority: RESOURCE_EXCEPTION_PRIORITY, action: { type: "allow" },
    condition: {
      tabIds: [tabId], topDomains: [host], requestDomains: [domain],
      regexFilter: "^(?:https?|wss?)://" + domain.replaceAll(".", "\\.") + "(?::[0-9]+)?(?:[/?#]|$)",
      excludedResourceTypes: ["main_frame"]
    }
  }] });
}

export async function endVisitPause(tabId, host) {
  const currentHost = host && normalizeHost(host);
  const rules = await dnr.getSessionRules();
  const removeRuleIds = rules.filter(({ priority, condition }) =>
    [VISIT_PAUSE_PRIORITY, RESOURCE_EXCEPTION_PRIORITY].includes(priority) &&
    condition.tabIds[0] === tabId && condition.topDomains[0] !== currentHost).map(({ id }) => id);
  if (removeRuleIds.length) {
    await dnr.updateSessionRules({ removeRuleIds });
    await refreshScriptlets();
  }
}

export async function changeSitePause(host, paused) {
  const { pausedSites } = await readProtection();
  const next = paused
    ? [...new Set([...pausedSites, host.replace(/\.$/, "")])]
    : pausedSites.filter((domain) => !domainMatches(host, domain));
  await writePausedSites(next);
}

export async function resumePausedSite(domain) {
  const { pausedSites } = await readProtection();
  const next = pausedSites.filter((site) => site !== domain);
  if (next.length !== pausedSites.length) await writePausedSites(next);
}

export function clearSitePauses() {
  return writePausedSites([]);
}

async function writePausedSites(domains) {
  if (domains.length > MAX_PAUSED_SITES) throw new LocalizedError("pauseLimit");
  domains.sort();
  const addRules = domains.length ? [
    {
      id: SITE_ALLOW_ID, priority: 1000, action: { type: "allow" },
      condition: { topDomains: domains, excludedResourceTypes: ["main_frame"] }
    },
    {
      id: SITE_NAVIGATION_ID, priority: 1000, action: { type: "allow" },
      condition: { requestDomains: domains, resourceTypes: ["main_frame"] }
    }
  ] : [];
  const existing = await dnr.getDynamicRules({ ruleIds: SITE_IDS });
  if (existing.length || addRules.length) {
    await dnr.updateDynamicRules({ removeRuleIds: existing.map(({ id }) => id), addRules });
  }
  await refreshScriptlets();
}
