import { domainToASCII } from "node:url";

// Scriptlets implemented by content/scriptlets.js. Names follow AdGuard; uBO aliases map onto them.
export const supportedScriptlets = new Set([
  "set-constant", "abort-on-property-read", "abort-on-property-write", "abort-current-inline-script",
  "abort-on-stack-trace", "prevent-fetch", "prevent-xhr", "prevent-window-open", "prevent-addEventListener",
  "prevent-setTimeout", "prevent-setInterval", "adjust-setTimeout", "adjust-setInterval",
  "prevent-element-src-loading", "prevent-requestAnimationFrame", "prevent-eval-if", "json-prune",
  "remove-attr", "remove-class", "set-attr", "remove-node-text", "set-cookie", "set-local-storage-item",
  "set-session-storage-item",
]);

const aliases = {
  "set": "set-constant", "acs": "abort-current-inline-script", "acis": "abort-current-inline-script",
  "abort-current-script": "abort-current-inline-script", "aopr": "abort-on-property-read",
  "aopw": "abort-on-property-write", "aost": "abort-on-stack-trace", "rmnt": "remove-node-text",
  "nostif": "prevent-setTimeout", "no-setTimeout-if": "prevent-setTimeout", "nosiif": "prevent-setInterval",
  "no-setInterval-if": "prevent-setInterval", "aeld": "prevent-addEventListener",
  "addEventListener-defuser": "prevent-addEventListener", "ra": "remove-attr", "rc": "remove-class",
  "nowoif": "prevent-window-open", "no-window-open-if": "prevent-window-open", "no-fetch-if": "prevent-fetch",
  "no-xhr-if": "prevent-xhr", "nano-stb": "adjust-setTimeout", "nano-sib": "adjust-setInterval",
  "no-requestAnimationFrame-if": "prevent-requestAnimationFrame", "noeval-if": "prevent-eval-if",
};

const maxArgument = 500;

function hostname(value) {
  if (!/^[\p{L}\p{N}.-]+$/u.test(value)) return null;
  const ascii = domainToASCII(value);
  const labels = ascii.split(".");
  return ascii.length <= 253 && labels.length >= 2 &&
    labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) && /[a-z]/.test(labels.at(-1))
    ? ascii : null;
}

// AdGuard: 'name', 'arg' with either quote and backslash escapes.
function adguardArguments(body) {
  const values = [];
  let index = 0;
  while (index < body.length) {
    while (body[index] === " " || body[index] === ",") index++;
    if (index >= body.length) break;
    const quote = body[index];
    if (quote !== "'" && quote !== '"') return null;
    let value = "";
    index++;
    while (index < body.length && body[index] !== quote) {
      if (body[index] === "\\" && index + 1 < body.length) index++;
      value += body[index++];
    }
    if (body[index] !== quote) return null;
    values.push(value);
    index++;
  }
  return values;
}

// uBO: name, arg, arg with "\," escaping a comma.
function ubolArguments(body) {
  const values = [];
  let current = "";
  for (let index = 0; index < body.length; index++) {
    if (body[index] === "\\" && body[index + 1] === ",") { current += ","; index++; continue; }
    if (body[index] === ",") { values.push(current.trim()); current = ""; continue; }
    current += body[index];
  }
  values.push(current.trim());
  return values.filter((value, index) => index === 0 || value !== "" || index < values.length - 1);
}

export function parseScriptlet(line) {
  const adguard = line.match(/^([^#]*)#(@?)%#\/\/scriptlet\((.*)\)$/);
  const ubo = line.match(/^([^#]*)#(@?)#\+js\((.*)\)$/);
  const match = adguard ?? ubo;
  if (!match) return null;
  const [, scope, exception, body] = match;
  const values = adguard ? adguardArguments(body) : ubolArguments(body);
  if (!values?.length) return null;
  const raw = values[0].replace(/\.js$/, "");
  const name = aliases[raw] ?? raw;
  const args = values.slice(1);
  if (!supportedScriptlets.has(name) || args.some(arg => arg.length > maxArgument)) return null;
  const include = [];
  const exclude = [];
  for (const entry of scope ? scope.split(",") : []) {
    const negative = entry.startsWith("~");
    const domain = hostname((negative ? entry.slice(1) : entry).trim());
    // Wildcard TLDs (site.*) and invalid names keep the whole filter out.
    if (!domain) return null;
    (negative ? exclude : include).push(domain);
  }
  // Generic scriptlets would run on every site. Only site-scoped ones are compiled.
  if (!include.length) return null;
  return { exception: exception === "@", name, args, include, exclude };
}

export function compileScriptlets(lines) {
  const rules = new Map();
  const exceptions = [];
  for (const line of lines) {
    const rule = parseScriptlet(line);
    if (!rule) continue;
    if (rule.exception) { exceptions.push(rule); continue; }
    const key = JSON.stringify([rule.name, rule.args, rule.exclude]);
    const current = rules.get(key) ?? { name: rule.name, args: rule.args, include: new Set(), exclude: rule.exclude };
    rule.include.forEach(domain => current.include.add(domain));
    rules.set(key, current);
  }
  const compiled = [];
  for (const rule of rules.values()) {
    const blocked = new Set(exceptions.filter(item => item.name === rule.name &&
      JSON.stringify(item.args) === JSON.stringify(rule.args)).flatMap(item => item.include));
    const include = [...rule.include].filter(domain => !blocked.has(domain)).sort();
    if (include.length) compiled.push([rule.name, rule.args, include, [...rule.exclude].sort()]);
  }
  return compiled.sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1);
}

export function scriptletDomains(compiled) {
  return [...new Set(compiled.flatMap(([, , include]) => include))].sort();
}

export function renderScriptletData(compiled, banner) {
  // Each data file pushes its rules for content/scriptlets.js, which runs last and removes the queue.
  return banner + "(() => {\n" +
    "  const key = \"__capiguardScriptletQueue\";\n" +
    "  const queue = Object.getOwnPropertyDescriptor(window, key)?.value ?? [];\n" +
    "  Object.defineProperty(window, key, { value: queue, configurable: true });\n" +
    "  queue.push(" + JSON.stringify(compiled) + ");\n" +
    "})();\n";
}
