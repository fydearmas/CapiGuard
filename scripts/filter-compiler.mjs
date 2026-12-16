import { domainToASCII } from "node:url";

const resourceTypes = {
  document: "main_frame",
  subdocument: "sub_frame",
  stylesheet: "stylesheet",
  script: "script",
  image: "image",
  xmlhttprequest: "xmlhttprequest",
  font: "font",
  media: "media",
  object: "object",
  ping: "ping",
  websocket: "websocket",
  webtransport: "webtransport",
  webbundle: "webbundle",
  other: "other",
};
const subresources = Object.values(resourceTypes).filter(type => type !== "main_frame");
const domainBatch = 200;
const genericLimit = 800;
const allowIdStart = 1000000;
// Keep explicit list blocks above temporary exceptions to the generic third-party block.
const listBlockPriority = 3;
const originPattern = "^https?://[^/?#]+";
// Redirects run one step above list blocks so the neutral resource replaces the blocked one.
const redirectPriority = listBlockPriority + 1;
// Bundled replacement resources, keyed by the names used in uBO and AdGuard filters.
export const redirectResources = {
  "noopjs": "/redirects/noop.js", "noop.js": "/redirects/noop.js",
  "nooptext": "/redirects/noop.txt", "noop.txt": "/redirects/noop.txt",
  "noopjson": "/redirects/noop.json", "noop.json": "/redirects/noop.json",
  "googlesyndication-adsbygoogle": "/redirects/googlesyndication-adsbygoogle.js",
  "googlesyndication_adsbygoogle.js": "/redirects/googlesyndication-adsbygoogle.js",
  "googletagservices-gpt": "/redirects/googletagservices-gpt.js",
  "googletagservices_gpt.js": "/redirects/googletagservices-gpt.js",
  "chartbeat.js": "/redirects/chartbeat.js",
};

// Compile only reviewed EasyPrivacy paths. Anchor them to the URL path so the
// same text in a query parameter cannot block an otherwise unrelated request.
const privacyPathRules = [
  ["/.well-known/shopify/monorail", String.raw`/\.well-known/shopify/monorail(?:[/?]|$)`, ["xmlhttprequest", "ping"]],
  ["/_vercel/insights/script.js", String.raw`/_vercel/insights/script\.js(?:[?]|$)`, ["script"]],
  ["/_vercel/speed-insights/script.js", String.raw`/_vercel/speed-insights/script\.js(?:[?]|$)`, ["script"]],
  ["/cdn-cgi/rum?", "/cdn-cgi/rum[?]", ["xmlhttprequest", "ping"]],
  ["/cdn-cgi/rum|", "/cdn-cgi/rum$", ["xmlhttprequest", "ping"]],
];

function hostname(value) {
  if (!/^[\p{L}\p{N}.-]+$/u.test(value)) return null;
  const ascii = domainToASCII(value);
  const labels = ascii.split(".");
  const validLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  return ascii.length <= 253 && labels.length >= 2 &&
    labels.every(label => validLabel.test(label)) && /[a-z]/.test(labels.at(-1))
    ? ascii : null;
}

function splitDomains(values) {
  const included = new Set();
  const excluded = new Set();
  for (const raw of values.split("|")) {
    const negative = raw.startsWith("~");
    const domain = hostname(negative ? raw.slice(1) : raw);
    if (!domain) return null;
    (negative ? excluded : included).add(domain);
  }
  return { included: [...included].sort(), excluded: [...excluded].sort() };
}

// A generic URL fragment needs enough literal text to stay specific to ad and tracking paths.
const minimumGenericLiteral = 5;

function genericPattern(pattern) {
  // Accept ABP fragments that DNR evaluates with the same semantics: wildcards, separators and
  // optional start and end anchors. Regular expressions stay out because Chromium caps regex rules.
  if (pattern.startsWith("/") && pattern.endsWith("/") && pattern.length > 2) return null;
  const body = pattern.replace(/^\|(?!\|)/, "").replace(/\|$/, "");
  if (!body || /[|]/.test(body) || body.includes("##") || body.includes("#@#") || /[^\x21-\x7e]/.test(body)) return null;
  return body.replace(/[*^]/g, "").length >= minimumGenericLiteral ? pattern : null;
}

function networkRule(source) {
  const allow = source.startsWith("@@");
  const line = allow ? source.slice(2) : source;
  const [pattern, suffix = "", ...extra] = line.split("$");
  if (extra.length || pattern.length > 512) return null;
  let domain = null;
  let path = null;
  let generic = null;
  if (pattern.startsWith("||")) {
    const [, rawDomain, rawPath] = pattern.match(/^\|\|([^/^]+)([\s\S]*)$/) || [];
    domain = rawDomain && hostname(rawDomain);
    path = rawPath;
    if (!domain || !/^(?:\/|\^)/.test(path)) return null;
    // DNR interprets wildcards and separator anchors. Require an ASCII URL filter.
    if (path.includes("##") || path.includes("#@#") || /[^\x21-\x7e]/.test(path) ||
        /[|]/.test(path.slice(0, -1))) return null;
  } else {
    generic = genericPattern(pattern);
    if (!generic) return null;
  }

  const positives = new Set();
  const negatives = new Set();
  const condition = {};
  let redirect = null;
  for (const option of suffix ? suffix.split(",") : []) {
    const negative = option.startsWith("~");
    const type = negative ? option.slice(1) : option;
    if (Object.hasOwn(resourceTypes, type)) {
      (negative ? negatives : positives).add(resourceTypes[type]);
    } else if (option === "third-party" || option === "~third-party") {
      if (condition.domainType) return null;
      condition.domainType = negative ? "firstParty" : "thirdParty";
    } else if (option.startsWith("redirect=") && !allow && !redirect) {
      // A redirect needs a bundled resource. Without one the filter keeps its old fate: it is skipped.
      redirect = redirectResources[option.slice("redirect=".length).split(":")[0]];
      if (!redirect) return null;
    } else if (option.startsWith("domain=")) {
      if (condition.initiatorDomains || condition.excludedInitiatorDomains) return null;
      const domains = splitDomains(option.slice("domain=".length));
      if (!domains) return null;
      if (domains.included.length) condition.initiatorDomains = domains.included;
      if (domains.excluded.length) condition.excludedInitiatorDomains = domains.excluded;
    } else {
      // Unknown flags can change the meaning of the whole rule.
      return null;
    }
  }

  const navigationException = allow && positives.has("main_frame");
  if (navigationException && [...positives].some(type => type !== "main_frame" && type !== "sub_frame")) {
    return null;
  }
  const defaults = navigationException ? ["main_frame", "sub_frame"] : subresources;
  condition.resourceTypes = defaults.filter(type =>
    (!positives.size || positives.has(type)) && !negatives.has(type)
  );
  if (!condition.resourceTypes.length) return null;
  // Redirect only the request types the filter names, so a script is never answered with an image.
  if (redirect && (!positives.size || condition.resourceTypes.includes("main_frame"))) return null;
  const blockAction = redirect ? "redirect:" + redirect : "block";

  if (generic) {
    // Generic fragments never block or allow a top-level navigation on their own.
    if (navigationException) return null;
    condition.urlFilter = generic;
    return { action: allow ? "allow" : blockAction, condition, domain: null };
  }
  const wholeDomain = path === "^";
  if (wholeDomain && !allow && !redirect && !condition.domainType && !condition.initiatorDomains) {
    condition.domainType = "thirdParty";
  }
  if (!wholeDomain) condition.urlFilter = `||${domain}${path}`;
  const action = navigationException ? "allowAllRequests" : allow ? "allow" : blockAction;
  return { action, condition, domain: wholeDomain ? domain : null };
}

export function compileNetwork(lines, { includePrivacyPaths = false } = {}) {
  const groups = new Map();
  // The reviewed path rules below replace their upstream lines with an anchored version.
  const reviewed = new Set(includePrivacyPaths ? privacyPathRules.map(([source]) => source) : []);
  for (const line of lines) {
    if (reviewed.has(line)) continue;
    const rule = networkRule(line);
    if (!rule) continue;
    const key = JSON.stringify([rule.action, rule.condition]);
    if (!groups.has(key)) groups.set(key, new Set());
    if (rule.domain) groups.get(key).add(rule.domain);
  }

  const compiled = [];
  let blockId = 1;
  let allowId = allowIdStart;
  for (const [key, domains] of [...groups.entries()].sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)) {
    const [type, condition] = JSON.parse(key);
    const extensionPath = type.startsWith("redirect:") ? type.slice("redirect:".length) : null;
    const block = type === "block" || extensionPath !== null;
    const append = (condition) => compiled.push({
      id: block ? blockId++ : allowId++,
      priority: extensionPath ? redirectPriority : block ? listBlockPriority : 10,
      action: extensionPath ? { type: "redirect", redirect: { extensionPath } } : { type },
      condition,
    });

    if (!domains.size) {
      append(condition);
      continue;
    }
    const sortedDomains = [...domains].sort();
    for (let i = 0; i < sortedDomains.length; i += domainBatch) {
      append({ ...condition, requestDomains: sortedDomains.slice(i, i + domainBatch) });
    }
  }
  if (includePrivacyPaths) {
    const upstream = new Set(lines);
    for (const [source, path, resourceTypes] of privacyPathRules) {
      if (!upstream.has(source)) continue;
      compiled.push({
        id: blockId++, priority: listBlockPriority, action: { type: "block" },
        condition: { regexFilter: originPattern + path, isUrlFilterCaseSensitive: true, resourceTypes },
      });
    }
  }
  return compiled;
}

// Accept bounded class and ID selectors with optional HTML tags, compound names,
// and standard combinators. Permit two explicit AdSense attributes as well.
const component = "(?:[a-zA-Z][a-zA-Z0-9-]*|\\*)?(?:[.#][a-zA-Z_-][a-zA-Z0-9_-]*)+";
const leading = `(?:${component}|[a-zA-Z][a-zA-Z0-9-]*)`;
const combinator = "(?: +| *[>+~] *)";
const safeSelector = new RegExp(`^(?:${leading}${combinator}){0,3}${component}$`);
// Scoped attribute selectors cover ad slots with generated class names.
// Accept only bounded standard CSS and leave generic selector rules unchanged.
const scopedAttribute = String.raw`\[(?:class|id|data-[a-zA-Z0-9-]+)(?:[~|^$*]?="[a-zA-Z0-9_/-]+")?\]`;
const scopedComponent = `(?:[a-zA-Z][a-zA-Z0-9-]*|\\*)?(?:[.#][a-zA-Z_-][a-zA-Z0-9_-]*|${scopedAttribute})+`;
const safeScopedSelector = new RegExp(`^(?=.*\\[)(?:(?:${scopedComponent}|[a-zA-Z][a-zA-Z0-9-]*)${combinator}){0,3}${scopedComponent}$`);
const adSenseSelector = /^ins\.adsbygoogle\[data-ad-(?:client|slot)\]$/;
const commonContainer = /^[.#](?:ad[-_]?(?:banner|container|frame|slot|unit|wrapper)|sponsored-ad)$/i;
const adLabel = /(?:^(?:ad|ads|advertisement|sponsored)$|^(?:ads?|advert|banner|sponsor)(?:[-_]|[A-Z])|(?:[-_])(?:ads?|advert|sponsor)(?:[-_]|$)|^google[-_]?ads|^ad(?:banner|block|box|container|frame|holder|leaderboard|sidebar|slot|spot|unit|wrapper))/;
const unscopedRoadblock = /^(?:[.#])(?:banner|sponsor|sponsored|sponsored-content|promoted|promotion|adblock|adblocker)$/i;

function sortEntries(map) {
  return Object.fromEntries([...map.entries()].sort(([a], [b]) => a < b ? -1 : a === b ? 0 : 1)
    .map(([key, values]) => [key, [...values].sort()]));
}

export function compileCosmetic(lines) {
  const genericPriority = new Set();
  const genericCommon = new Set();
  const genericComplex = new Set();
  const domains = new Map();
  const exceptions = new Map();
  const skipGeneric = new Set(["localhost"]);
  const skipAll = new Set();
  for (const line of lines) {
    const hideException = line.match(/^@@\|\|([^/^]+)\^\$(generichide|elemhide)$/);
    if (hideException) {
      const domain = hostname(hideException[1]);
      if (domain) (hideException[2] === "generichide" ? skipGeneric : skipAll).add(domain);
      continue;
    }
    const isException = line.includes("#@#");
    const parts = line.split(isException ? "#@#" : "##");
    if (parts.length !== 2 || parts[0].includes("#")) continue;
    const [scope, selector] = parts;
    const scoped = scope || isException;
    if (selector.length > 140 || !(safeSelector.test(selector) || adSenseSelector.test(selector) ||
      (scoped && safeScopedSelector.test(selector)))) continue;
    if (!scope && !isException) {
      if (adSenseSelector.test(selector) || commonContainer.test(selector)) {
        genericPriority.add(selector);
        continue;
      }
      const labels = selector.match(/[.#][^ .#>+~]+/g) || [];
      if (!labels.some(label => adLabel.test(label.slice(1))) || unscopedRoadblock.test(selector)) continue;
      (/^[.#][\w-]+$/.test(selector) ? genericCommon : genericComplex).add(selector);
      continue;
    }
    const included = scope ? scope.split(",").map(hostname) : ["*"];
    if (included.some(domain => !domain)) continue;
    const target = isException ? exceptions : domains;
    for (const domain of included) {
      if (!target.has(domain)) target.set(domain, new Set());
      target.get(domain).add(selector);
    }
  }
  const generic = [...genericPriority].sort();
  generic.push(...[...genericCommon].sort((a, b) => a.length - b.length || (a < b ? -1 : a === b ? 0 : 1)));
  generic.push(...[...genericComplex].sort((a, b) => a.length - b.length || (a < b ? -1 : a === b ? 0 : 1)));
  return {
    generic: generic.slice(0, genericLimit).sort(),
    domains: sortEntries(domains),
    exceptions: sortEntries(exceptions),
    skipGeneric: [...skipGeneric].sort(),
    skipAll: [...skipAll].sort(),
  };
}

export function renderJSON(items) {
  return "[\n" + items.map(item => "  " + JSON.stringify(item)).join(",\n") + "\n]\n";
}
