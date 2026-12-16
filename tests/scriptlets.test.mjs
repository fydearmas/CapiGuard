import assert from "node:assert/strict";
import test from "node:test";
import { compileScriptlets, parseScriptlet } from "../scripts/scriptlet-compiler.mjs";
import { compileNetwork } from "../scripts/filter-compiler.mjs";

test("lee scriptlets de AdGuard con comillas simples o dobles y escapes", () => {
  assert.deepEqual(parseScriptlet("a.com,~b.a.com#%#//scriptlet('set-constant', 'ads.on', 'false')"),
    { exception: false, name: "set-constant", args: ["ads.on", "false"], include: ["a.com"], exclude: ["b.a.com"] });
  assert.deepEqual(parseScriptlet(`a.com#%#//scriptlet("prevent-fetch", "it\\"s")`).args, [`it"s`]);
});

test("traduce los alias de uBO y conserva las comas escapadas", () => {
  const rule = parseScriptlet("a.com##+js(acs, document.write, foo\\, bar)");
  assert.equal(rule.name, "abort-current-inline-script");
  assert.deepEqual(rule.args, ["document.write", "foo, bar"]);
  assert.equal(parseScriptlet("a.com##+js(set-constant.js, x, true)").name, "set-constant");
});

test("descarta scriptlets genéricos, comodines y funciones no admitidas o de confianza", () => {
  assert.equal(parseScriptlet("#%#//scriptlet('set-constant', 'x', 'true')"), null);
  assert.equal(parseScriptlet("site.*#%#//scriptlet('set-constant', 'x', 'true')"), null);
  assert.equal(parseScriptlet("a.com#%#//scriptlet('trusted-set-constant', 'x', 'clear')"), null);
  assert.equal(parseScriptlet("a.com#%#//scriptlet('google-ima3')"), null);
});

test("agrupa dominios y aplica excepciones por dominio", () => {
  const compiled = compileScriptlets([
    "a.com#%#//scriptlet('prevent-window-open')",
    "b.com#%#//scriptlet('prevent-window-open')",
    "c.com#%#//scriptlet('prevent-window-open')",
    "b.com#@%#//scriptlet('prevent-window-open')",
  ]);
  assert.deepEqual(compiled, [["prevent-window-open", [], ["a.com", "c.com"], []]]);
});

test("las redirecciones solo usan recursos incluidos y tipos explícitos", () => {
  const [redirect] = compileNetwork(["||ads.example.com/x.js$script,redirect=noopjs"]);
  assert.deepEqual(redirect.action, { type: "redirect", redirect: { extensionPath: "/redirects/noop.js" } });
  assert.equal(redirect.priority, 4);
  assert.deepEqual(redirect.condition.resourceTypes, ["script"]);
  assert.deepEqual(compileNetwork(["||ads.example.com/x.js$redirect=noopjs"]), []);
  assert.deepEqual(compileNetwork(["||ads.example.com/x.mp4$media,redirect=noopmp4-1s"]), []);
  assert.deepEqual(compileNetwork(["@@||ads.example.com/x.js$script,redirect=noopjs"]), []);
});

test("los filtros de ruta genérica no bloquean navegaciones ni aceptan fragmentos cortos", () => {
  const [rule] = compileNetwork(["/prebid-loader.$script"]);
  assert.equal(rule.condition.urlFilter, "/prebid-loader.");
  assert.deepEqual(rule.condition.resourceTypes, ["script"]);
  assert.deepEqual(compileNetwork(["/ad/"]), []);
  assert.deepEqual(compileNetwork(["/banner-ad/$document"]), []);
  assert.deepEqual(compileNetwork(["/^https?:\\/\\/ads/"]), []);
});
