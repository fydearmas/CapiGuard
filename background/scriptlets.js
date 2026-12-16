// Registers the page scriptlets for the sites that have rules, following the protection state in DNR.
const BASE_FILTERS = ["tracker_rules", "easylist", "easyprivacy", "reputation"];
const REGIONAL_FILTER = "adguard_es_pt";
const SITE_ALLOW_ID = 1000001;
const VISIT_PAUSE_PRIORITY = 1000;
const ENGINE = "content/scriptlets.js";
const SOURCES = [
  { id: "capiguard-scriptlets-base", data: "rules/scriptlets-base.js", ruleset: null },
  { id: "capiguard-scriptlets-regional", data: "rules/adguard-es-pt/scriptlets.js", ruleset: REGIONAL_FILTER },
];

const domainCache = new Map();
let pending = Promise.resolve();

async function sourceDomains(path) {
  if (!domainCache.has(path)) {
    domainCache.set(path, fetch(chrome.runtime.getURL(path)).then(response => response.text()).then(text => {
      const rules = JSON.parse(text.match(/queue\.push\((.*)\);/)[1]);
      return [...new Set(rules.flatMap(([, , include]) => include))].sort();
    }).catch(error => {
      domainCache.delete(path);
      throw error;
    }));
  }
  return domainCache.get(path);
}

const sitePatterns = domain => ["*://" + domain + "/*", "*://*." + domain + "/*"];

async function desiredScripts() {
  const [rulesets, dynamicRules, sessionRules] = await Promise.all([
    chrome.declarativeNetRequest.getEnabledRulesets(),
    chrome.declarativeNetRequest.getDynamicRules({ ruleIds: [SITE_ALLOW_ID] }),
    chrome.declarativeNetRequest.getSessionRules(),
  ]);
  if (!BASE_FILTERS.every(id => rulesets.includes(id))) return [];
  const pausedSites = dynamicRules[0]?.condition.topDomains ?? [];
  // A diagnostic pause applies to one tab; scriptlets stop for that host until it ends.
  const visitHosts = sessionRules.filter(({ priority }) => priority === VISIT_PAUSE_PRIORITY)
    .flatMap(({ condition }) => condition.topDomains ?? []);
  const excludeMatches = [...new Set([...pausedSites.flatMap(sitePatterns), ...visitHosts.map(host => "*://" + host + "/*")])].sort();
  const scripts = [];
  for (const source of SOURCES) {
    if (source.ruleset && !rulesets.includes(source.ruleset)) continue;
    const domains = await sourceDomains(source.data);
    if (!domains.length) continue;
    scripts.push({
      id: source.id, js: [source.data, ENGINE], matches: domains.flatMap(sitePatterns),
      ...(excludeMatches.length ? { excludeMatches } : {}),
      runAt: "document_start", world: "MAIN", allFrames: true, persistAcrossSessions: true,
    });
  }
  return scripts;
}

const same = (a = [], b = []) => a.length === b.length && a.every((value, index) => value === b[index]);

async function applyScripts() {
  const desired = await desiredScripts();
  const ids = SOURCES.map(({ id }) => id);
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids });
  const wanted = new Map(desired.map(script => [script.id, script]));
  const stale = registered.filter(script => {
    const next = wanted.get(script.id);
    return !next || !same(script.js, next.js) || !same(script.matches, next.matches) ||
      !same(script.excludeMatches, next.excludeMatches) || script.world !== "MAIN";
  }).map(({ id }) => id);
  if (stale.length) await chrome.scripting.unregisterContentScripts({ ids: stale });
  const present = new Set(registered.map(({ id }) => id).filter(id => !stale.includes(id)));
  const additions = desired.filter(({ id }) => !present.has(id));
  if (additions.length) await chrome.scripting.registerContentScripts(additions);
}

// Serialized: protection changes can arrive in quick succession.
export function syncScriptlets() {
  pending = pending.catch(() => {}).then(applyScripts);
  return pending;
}

export async function scriptletStatus() {
  const registered = await chrome.scripting.getRegisteredContentScripts({ ids: SOURCES.map(({ id }) => id) });
  return registered.map(({ id, matches, excludeMatches = [] }) => ({ id, sites: matches.length / 2, excluded: excludeMatches.length }));
}
