import { LocalizedError } from "../utils/i18n.js";

const FILTERS = ["tracker_rules", "easylist", "easyprivacy", "reputation"];
export const REGIONAL_FILTER = "adguard_es_pt";
const LEVEL_FILTERS = {
  moderate: [],
  medium: ["privacy_medium"],
  severe: ["privacy_medium", "privacy_severe"]
};
const STATIC_FILTERS = [...FILTERS, REGIONAL_FILTER, ...LEVEL_FILTERS.severe];
const PROTECTION_KEYS = ["protectionEnabled", "regionalEnabled", "privacyLevel"];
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
  await setRulesEnabled(previous).catch(() => {});
  return previous.classifyCookies !== false;
}

export function isPrivacyLevel(level) {
  return typeof level === "string" && Object.hasOwn(LEVEL_FILTERS, level);
}

function preferredLevel(settings) {
  return isPrivacyLevel(settings.privacyLevel) ? settings.privacyLevel : "moderate";
}

function requiredRulesets(settings) {
  if (settings.protectionEnabled === false) return [];
  const desired = [...FILTERS, ...LEVEL_FILTERS[preferredLevel(settings)]];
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

export async function readProtection() {
  const classifyCookies = await protectionReady;
  const [rulesets, rules, visitRules, settings] = await Promise.all([
    dnr.getEnabledRulesets(),
    dnr.getDynamicRules({ ruleIds: [SITE_ALLOW_ID] }),
    dnr.getSessionRules(),
    chrome.storage.local.get([...PROTECTION_KEYS, "classifyCookies"])
  ]);
  const expected = requiredRulesets(settings);
  const privacyLevel = rulesets.includes("privacy_severe") ? "severe"
    : rulesets.includes("privacy_medium") ? "medium" : "moderate";
  return {
    enabled: FILTERS.every((id) => rulesets.includes(id)),
    privacyLevel,
    privacyLevelPreferred: preferredLevel(settings),
    regionalEnabled: rulesets.includes(REGIONAL_FILTER),
    regionalPreferred: settings.regionalEnabled === true,
    partial: STATIC_FILTERS.some((id) => rulesets.includes(id) !== expected.includes(id)),
    pausedSites: rules[0]?.condition.topDomains ?? [],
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
  await setRulesEnabled({ ...previous, ...change });
  try {
    await chrome.storage.local.set(change);
  } catch (error) {
    await setRulesEnabled(previous);
    throw error;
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

function domainMatches(host, domain) {
  const normalizedHost = host.replace(/\.$/, "");
  return normalizedHost === domain || normalizedHost.endsWith("." + domain);
}

export function pagePolicy(protection, host, tabId) {
  const pause = protection.pausedSites.find((domain) => domainMatches(host, domain));
  const visitPaused = protection.visits.some((visit) => visit.tabId === tabId && visit.host === normalizeHost(host));
  return { enabled: protection.enabled && !pause && !visitPaused, pause: pause ?? null, visitPaused };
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
  if (removeRuleIds.length) await dnr.updateSessionRules({ removeRuleIds });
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
}
