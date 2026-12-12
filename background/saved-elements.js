export const SITE_ELEMENT_LIMIT = 25;
export const TOTAL_ELEMENT_LIMIT = 250;
const tagPattern = /^(?:a|article|aside|div|figure|footer|iframe|img|ins|li|p|section|span|video)$/;
const tokenPattern = /^[A-Za-z_][A-Za-z0-9_-]{1,63}$/;

export function validElementRule(rule) {
  return typeof rule?.tag === "string" && tagPattern.test(rule.tag) &&
    (rule.kind === "id" || rule.kind === "class") &&
    typeof rule.value === "string" && tokenPattern.test(rule.value);
}

export function parseElementSelector(selector) {
  const match = typeof selector === "string" && /^([a-z]+)([.#])([\w-]+)$/.exec(selector.trim());
  if (!match) return null;
  const [, tag, separator, value] = match;
  const rule = { tag, kind: separator === "#" ? "id" : "class", value };
  return validElementRule(rule) ? rule : null;
}

export const elementRuleId = ({ tag, kind, value }) => tag + (kind === "id" ? "#" : ".") + value;

export function siteElements(saved, host) {
  return Object.hasOwn(saved, host) && Array.isArray(saved[host])
    ? saved[host].filter(validElementRule).slice(0, SITE_ELEMENT_LIMIT) : [];
}

export function withSiteElement(saved, host, rule) {
  const rules = siteElements(saved, host);
  if (rules.some(item => elementRuleId(item) === elementRuleId(rule))) return saved;
  const total = Object.keys(saved).reduce((sum, key) => sum + siteElements(saved, key).length, 0);
  if (rules.length >= SITE_ELEMENT_LIMIT || total >= TOTAL_ELEMENT_LIMIT) return null;
  return { ...saved, [host]: [...rules, rule] };
}

export function withoutSiteElement(saved, host, id) {
  const next = { ...saved };
  const rules = siteElements(saved, host).filter(rule => elementRuleId(rule) !== id);
  if (rules.length) next[host] = rules;
  else delete next[host];
  return next;
}
