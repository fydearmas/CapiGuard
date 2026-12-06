import { additionalTrackers } from "../rules/adguard-tracking/domains.js";
import { navigationCleaningRules } from "../utils/clean-url.js";

const mediumBlock = {
  "priority": 3,
  "action": {
    "type": "block"
  },
  "condition": {
    "domainType": "thirdParty",
    "requestDomains": [
      "api-js.mixpanel.com",
      "api-eu.mixpanel.com",
      "cdn.mouseflow.com",
      "insights.hotjar.com",
      "edge.fullstory.com",
      "edge.eu1.fullstory.com",
      "rs.fullstory.com",
      "rs.eu1.fullstory.com",
      "browser-intake-datadoghq.com",
      "browser-intake-datadoghq.eu",
      "browser-intake-us3-datadoghq.com",
      "browser-intake-us5-datadoghq.com",
      "browser-intake-ap1-datadoghq.com",
      "browser-intake-ap2-datadoghq.com",
      "browser-intake-uk1-datadoghq.com",
      "browser-intake-ddog-gov.com",
      "browser-intake-us2-ddog-gov.com",
      "sessions.bugsnag.com",
      "metrika.yandex.ru",
      "metrica.yandex.com",
      "mc.yandex.ru",
      "mc.yandex.com",
      "mc.webvisor.com",
      "mc.webvisor.org",
      "appmetrica.yandex.ru",
      "redirect.appmetrica.yandex.com",
      "impression.appmetrica.yandex.com"
    ],
    "excludedResourceTypes": [
      "main_frame"
    ]
  }
};
const severeBlock = {
  "priority": 1,
  "action": {
    "type": "block"
  },
  "condition": {
    "regexFilter": "^(?:https?|wss?)://",
    "domainType": "thirdParty",
    "excludedResourceTypes": [
      "main_frame"
    ]
  }
};

export const tierRules = [
  { level: "medium", key: "privacy_medium", rule: mediumBlock, counted: true },
  { level: "severe", key: "privacy_severe", rule: severeBlock, counted: true },
  { level: "medium", key: "adguard_tracking", counted: true, rule: {
    priority: 3, action: { type: "block" },
    condition: {
      domainType: "thirdParty",
      requestDomains: additionalTrackers,
      resourceTypes: ["xmlhttprequest", "ping"]
    }
  } },
  ...navigationCleaningRules.map(rule => ({ level: "medium", rule }))
];

const firstTierRule = 2000001;
const scopeSlots = 1000;
const ranking = { moderate: 0, medium: 1, severe: 2 };
const belongsTo = (host, domain) => host === domain || host.endsWith("." + domain);

export function overriddenLevel(sites, host) {
  const domain = Object.keys(sites).filter(site => belongsTo(host, site))
    .sort((left, right) => right.length - left.length)[0];
  return domain ? { domain, level: sites[domain] } : null;
}

function scopesFor(level, fallback, sites) {
  const entries = [[null, fallback], ...Object.entries(sites).sort(([a], [b]) => a.localeCompare(b))];
  return entries.filter(([_, value]) => ranking[value] >= ranking[level]).map(([domain]) => ({
    domain,
    exclude: Object.keys(sites).filter(site => !domain || (site !== domain && belongsTo(site, domain))).sort()
  }));
}

export function scopedTierRules(fallback, sites) {
  const scopes = { medium: scopesFor("medium", fallback, sites), severe: scopesFor("severe", fallback, sites) };
  return tierRules.flatMap(({ level, rule }, typeIndex) => scopes[level].map(({ domain, exclude }, index) => {
    const navigation = rule.condition.resourceTypes?.includes("main_frame");
    const includeKey = navigation ? "requestDomains" : "topDomains";
    const excludeKey = navigation ? "excludedRequestDomains" : "excludedTopDomains";
    const condition = { ...rule.condition };
    if (domain) condition[includeKey] = [domain];
    if (exclude.length) condition[excludeKey] = exclude;
    return { ...rule, id: firstTierRule + typeIndex * scopeSlots + index, condition };
  }));
}

export function tierRuleMatch(id) {
  const type = tierRules[Math.floor((id - firstTierRule) / scopeSlots)];
  return type?.counted ? type.key : null;
}

export function isTierRule(id) {
  return id >= firstTierRule && id < firstTierRule + tierRules.length * scopeSlots;
}
