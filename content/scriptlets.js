// CapiGuard scriptlets. MIT License.
// Runs in the page's MAIN world at document_start, after the rule files that queue their data.
// The service worker only registers this file for sites with rules while protection is active.
(() => {
  "use strict";
  const key = "__capiguardScriptletQueue";
  const queue = Object.getOwnPropertyDescriptor(window, key)?.value;
  try { delete window[key]; } catch {}
  if (!Array.isArray(queue)) return;

  const host = location.hostname.toLowerCase().replace(/\.$/, "");
  const onDomain = domain => host === domain || host.endsWith("." + domain);
  const rules = queue.flat().filter(([, , include, exclude]) =>
    include.some(onDomain) && !exclude.some(onDomain));
  if (!rules.length) return;

  const { defineProperty, getOwnPropertyDescriptor } = Object;
  const nativeToString = Function.prototype.toString;
  const noop = () => {};
  const isObject = value => value !== null && (typeof value === "object" || typeof value === "function");

  // "/re/flags" is a regular expression, "" and "*" match everything, anything else is a substring.
  // Only the scriptlets whose syntax defines it accept a leading "!" to invert the match.
  function matcher(value = "", { negation = false } = {}) {
    let negate = false;
    if (negation && value.startsWith("!")) { negate = true; value = value.slice(1); }
    let test;
    const regex = value.match(/^\/(.+)\/([dgimsuy]*)$/);
    if (regex) {
      try {
        const pattern = new RegExp(regex[1], regex[2].replace("g", ""));
        test = text => pattern.test(text);
      } catch { test = () => false; }
    } else if (value === "" || value === "*") {
      test = () => true;
    } else {
      test = text => String(text).includes(value);
    }
    return negate ? text => !test(text) : test;
  }

  function constant(value) {
    const values = {
      undefined: undefined, false: false, true: true, null: null, emptyObj: {}, emptyArr: [], "": "",
      emptyStr: "", noopFunc: function () {}, noopCallbackFunc: () => noop, trueFunc: () => true,
      falseFunc: () => false, throwFunc: () => { throw new Error(); }, noopPromiseResolve: () => Promise.resolve(),
      noopPromiseReject: () => Promise.reject(), yes: "yes", no: "no", "-1": -1,
    };
    if (Object.hasOwn(values, value)) return { ok: true, value: values[value] };
    if (/^\d{1,5}$/.test(value) && Number(value) <= 32767) return { ok: true, value: Number(value) };
    return { ok: false };
  }

  // Walks "a.b.c". When an intermediate object does not exist yet, waits for it to be assigned.
  function trapChain(owner, chain, install) {
    const dot = chain.indexOf(".");
    if (dot === -1) { install(owner, chain); return; }
    const head = chain.slice(0, dot);
    const rest = chain.slice(dot + 1);
    const current = owner[head];
    if (isObject(current)) { trapChain(current, rest, install); return; }
    const descriptor = getOwnPropertyDescriptor(owner, head);
    if (descriptor && !descriptor.configurable) return;
    let value = current;
    try {
      defineProperty(owner, head, {
        configurable: true,
        get: () => value,
        set(next) {
          value = next;
          if (isObject(next)) trapChain(next, rest, install);
        },
      });
    } catch {}
  }

  const abortError = () => new ReferenceError("CapiGuard");

  function setConstant(chain, raw, stack) {
    const { ok, value } = constant(raw);
    if (!ok || !chain) return;
    const stackTest = stack ? matcher(stack) : null;
    trapChain(window, chain, (owner, prop) => {
      const descriptor = getOwnPropertyDescriptor(owner, prop);
      if (descriptor && !descriptor.configurable) return;
      let original = owner[prop];
      try {
        defineProperty(owner, prop, {
          configurable: true,
          get: () => (!stackTest || stackTest(new Error().stack ?? "")) ? value : original,
          set(next) { original = next; },
        });
      } catch {}
    });
  }

  function abortOnRead(chain) {
    trapChain(window, chain, (owner, prop) => {
      try { defineProperty(owner, prop, { configurable: true, get() { throw abortError(); }, set() {} }); } catch {}
    });
  }

  function abortOnWrite(chain) {
    trapChain(window, chain, (owner, prop) => {
      let value = owner[prop];
      try {
        defineProperty(owner, prop, { configurable: true, get: () => value, set() { throw abortError(); } });
      } catch {}
      void value;
    });
  }

  function guardedAccess(chain, shouldAbort) {
    trapChain(window, chain, (owner, prop) => {
      const descriptor = getOwnPropertyDescriptor(owner, prop);
      if (descriptor && !descriptor.configurable) return;
      let value = owner[prop];
      try {
        defineProperty(owner, prop, {
          configurable: true,
          get() { if (shouldAbort()) throw abortError(); return value; },
          set(next) { if (shouldAbort()) throw abortError(); value = next; },
        });
      } catch {}
    });
  }

  function abortCurrentInlineScript(chain, search) {
    const test = matcher(search);
    guardedAccess(chain, () => {
      const script = document.currentScript;
      return script instanceof HTMLScriptElement && !script.src && test(script.textContent);
    });
  }

  function abortOnStackTrace(chain, stack) {
    if (!stack) return;
    const test = matcher(stack);
    guardedAccess(chain, () => test(new Error().stack ?? ""));
  }

  // "key:value" pairs match request properties; a bare value matches the URL.
  function requestMatcher(props) {
    if (!props || props === "*") return () => true;
    const conditions = props.split(" ").filter(Boolean).map(part => {
      const colon = part.indexOf(":");
      const known = colon > 0 && ["url", "method", "headers", "body", "credentials", "cache", "redirect",
        "referrer", "referrerPolicy", "integrity", "keepalive", "signal", "mode"].includes(part.slice(0, colon));
      return known ? [part.slice(0, colon), matcher(part.slice(colon + 1))] : ["url", matcher(part)];
    });
    return details => conditions.every(([name, test]) => details[name] !== undefined && test(String(details[name])));
  }

  function bodyFor(kind) {
    return kind === "emptyArr" ? "[]" : kind === "emptyStr" ? "" : "{}";
  }

  function preventFetch(props, responseBody = "emptyObj") {
    const test = requestMatcher(props);
    const nativeFetch = window.fetch;
    if (typeof nativeFetch !== "function") return;
    window.fetch = new Proxy(nativeFetch, {
      apply(target, thisArg, args) {
        let details;
        try {
          const [input, init = {}] = args;
          details = { ...init, url: input instanceof Request ? input.url : String(input),
            method: init.method ?? (input instanceof Request ? input.method : "GET") };
        } catch { return Reflect.apply(target, thisArg, args); }
        if (!test(details)) return Reflect.apply(target, thisArg, args);
        const response = new Response(bodyFor(responseBody), { status: 200, statusText: "OK" });
        defineProperty(response, "url", { value: details.url });
        return Promise.resolve(response);
      },
    });
  }

  function preventXhr(props, responseText = "") {
    const test = requestMatcher(props);
    const prototype = XMLHttpRequest.prototype;
    const open = prototype.open;
    const send = prototype.send;
    const blocked = new WeakSet();
    prototype.open = function (method, url, ...rest) {
      if (test({ method, url: String(url) })) blocked.add(this); else blocked.delete(this);
      return open.call(this, method, url, ...rest);
    };
    prototype.send = function (...args) {
      if (!blocked.has(this)) return send.apply(this, args);
      const xhr = this;
      for (const [name, value] of [["readyState", 4], ["status", 200], ["statusText", "OK"],
        ["responseText", responseText], ["response", responseText]]) {
        try { defineProperty(xhr, name, { configurable: true, value }); } catch {}
      }
      setTimeout(() => {
        for (const type of ["readystatechange", "load", "loadend"]) xhr.dispatchEvent(new Event(type));
      }, 1);
    };
  }

  function preventWindowOpen(first = "", second = "") {
    // Legacy syntax: '1' blocks matching URLs, '0' blocks the rest.
    let test;
    if (first === "1" || first === "0") {
      const inner = matcher(second);
      test = first === "1" ? inner : url => !inner(url);
    } else {
      test = matcher(first, { negation: true });
    }
    const nativeOpen = window.open;
    window.open = new Proxy(nativeOpen, {
      apply(target, thisArg, args) {
        if (!test(String(args[0] ?? ""))) return Reflect.apply(target, thisArg, args);
        return new Proxy({ closed: false, close: noop, focus: noop, blur: noop, postMessage: noop }, {
          get: (object, prop) => prop in object ? object[prop] : noop,
        });
      },
    });
  }

  function preventAddEventListener(type = "", listener = "") {
    const typeTest = matcher(type);
    const listenerTest = matcher(listener);
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (eventType, callback, ...rest) {
      let source = "";
      try { source = typeof callback === "function" ? nativeToString.call(callback) : String(callback); } catch {}
      if (typeTest(String(eventType)) && listenerTest(source)) return undefined;
      return add.call(this, eventType, callback, ...rest);
    };
  }

  function timerSource(callback) {
    try { return typeof callback === "function" ? nativeToString.call(callback) : String(callback); } catch { return ""; }
  }

  function preventTimer(name, search = "", delay = "") {
    const test = matcher(search, { negation: true });
    const negateDelay = delay.startsWith("!");
    const wanted = delay ? Number(delay.replace("!", "")) : null;
    const native = window[name];
    window[name] = new Proxy(native, {
      apply(target, thisArg, args) {
        const [callback, timeout] = args;
        const delayMatches = wanted === null || ((Number(timeout) === wanted) !== negateDelay);
        if (test(timerSource(callback)) && delayMatches) return Reflect.apply(target, thisArg, [noop, timeout]);
        return Reflect.apply(target, thisArg, args);
      },
    });
  }

  function adjustTimer(name, search = "", interval = "1000", boost = "0.05") {
    const test = matcher(search);
    const wanted = Number(interval) || 1000;
    const factor = Math.min(Math.max(Number(boost) || 0.05, 0.001), 50);
    const native = window[name];
    window[name] = new Proxy(native, {
      apply(target, thisArg, args) {
        if (Number(args[1]) === wanted && test(timerSource(args[0]))) args[1] = wanted * factor;
        return Reflect.apply(target, thisArg, args);
      },
    });
  }

  function preventRequestAnimationFrame(search = "") {
    const test = matcher(search);
    const native = window.requestAnimationFrame;
    window.requestAnimationFrame = new Proxy(native, {
      apply(target, thisArg, args) {
        return Reflect.apply(target, thisArg, test(timerSource(args[0])) ? [noop] : args);
      },
    });
  }

  function preventEvalIf(search = "") {
    const test = matcher(search);
    const native = window.eval;
    window.eval = new Proxy(native, {
      apply(target, thisArg, args) {
        return test(String(args[0])) ? undefined : Reflect.apply(target, thisArg, args);
      },
    });
  }

  const sourceTags = { script: HTMLScriptElement, img: HTMLImageElement, iframe: HTMLIFrameElement, link: HTMLLinkElement };
  const replacements = {
    script: "data:text/javascript,", img: "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==",
    iframe: "about:blank", link: "data:text/plain,",
  };

  function preventElementSrcLoading(tag, search) {
    const type = sourceTags[tag];
    if (!type || !search) return;
    const test = matcher(search);
    const property = tag === "link" ? "href" : "src";
    const descriptor = getOwnPropertyDescriptor(type.prototype, property);
    if (descriptor?.set) {
      defineProperty(type.prototype, property, {
        ...descriptor,
        set(value) { return descriptor.set.call(this, test(String(value)) ? replacements[tag] : value); },
      });
    }
    const setAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (this instanceof type && String(name).toLowerCase() === property && test(String(value))) {
        value = replacements[tag];
      }
      return setAttribute.call(this, name, value);
    };
  }

  // Removes "a.b", "a.*.b" or "a.[].b" paths from parsed JSON.
  function prunePath(object, path) {
    const [head, ...rest] = path;
    if (!isObject(object)) return false;
    if (!rest.length) {
      if (head === "*" || head === "[]") return false;
      if (!Object.hasOwn(object, head)) return false;
      delete object[head];
      return true;
    }
    const children = head === "*" || head === "[]" ? Object.values(object) : [object[head]];
    let removed = false;
    for (const child of children) removed = prunePath(child, rest) || removed;
    return removed;
  }

  function hasPath(object, path) {
    let current = object;
    for (const part of path) {
      if (!isObject(current) || !Object.hasOwn(current, part)) return false;
      current = current[part];
    }
    return true;
  }

  function jsonPrune(remove = "", required = "") {
    const paths = remove.split(" ").filter(Boolean).map(path => path.split("."));
    const requirements = required.split(" ").filter(Boolean).map(path => path.split("."));
    if (!paths.length) return;
    const prune = data => {
      if (requirements.length && !requirements.every(path => hasPath(data, path))) return data;
      for (const path of paths) prunePath(data, path);
      return data;
    };
    const parse = JSON.parse;
    JSON.parse = new Proxy(parse, { apply: (target, thisArg, args) => prune(Reflect.apply(target, thisArg, args)) });
    const json = Response.prototype.json;
    Response.prototype.json = new Proxy(json, {
      apply: (target, thisArg, args) => Reflect.apply(target, thisArg, args).then(prune),
    });
  }

  // DOM scriptlets run now, when the document is parsed, and on later changes.
  function onDom(apply) {
    const run = () => { try { apply(); } catch {} };
    run();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
    let scheduled = false;
    new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; run(); });
    }).observe(document, { childList: true, subtree: true, attributes: true });
  }

  function removeAttr(attributes = "", selector = "") {
    const names = attributes.split("|").map(name => name.trim()).filter(Boolean);
    if (!names.length) return;
    const target = selector || names.map(name => "[" + CSS.escape(name) + "]").join(",");
    onDom(() => {
      for (const element of document.querySelectorAll(target)) names.forEach(name => element.removeAttribute(name));
    });
  }

  function removeClass(classes = "", selector = "") {
    const names = classes.split("|").map(name => name.trim()).filter(Boolean);
    if (!names.length) return;
    const target = selector || names.map(name => "." + CSS.escape(name)).join(",");
    onDom(() => {
      for (const element of document.querySelectorAll(target)) element.classList.remove(...names);
    });
  }

  function setAttr(selector = "", attribute = "", value = "") {
    if (!selector || !attribute || !/^(?:|true|false|-?\d{1,5})$/.test(value)) return;
    onDom(() => {
      for (const element of document.querySelectorAll(selector)) {
        if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
      }
    });
  }

  function removeNodeText(nodeName = "", search = "") {
    const nameTest = matcher(nodeName);
    const textTest = matcher(search);
    if (!search) return;
    onDom(() => {
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      const remove = [];
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (nameTest(node.nodeName.toLowerCase()) && textTest(node.textContent ?? "")) remove.push(node);
      }
      for (const node of remove) {
        if (node.nodeType === Node.TEXT_NODE) node.textContent = ""; else node.remove();
      }
    });
  }

  const safeStorageValues = /^(?:|true|false|yes|no|on|off|ok|accept|accepted|reject|rejected|allow|deny|y|n|-1|\d{1,5}|undefined|null|emptyObj|emptyArr|\$remove\$)$/i;

  function storedValue(value) {
    return value === "emptyObj" ? "{}" : value === "emptyArr" ? "[]" : value;
  }

  function setCookie(name, value = "") {
    if (!/^[\w.-]{1,100}$/.test(name ?? "") || !safeStorageValues.test(value) || value === "$remove$") return;
    try {
      document.cookie = encodeURIComponent(name) + "=" + encodeURIComponent(storedValue(value)) + "; path=/; max-age=31536000";
    } catch {}
  }

  function setStorageItem(storage, name, value = "") {
    if (!name || name.length > 200 || !safeStorageValues.test(value)) return;
    try {
      const target = window[storage];
      if (value === "$remove$") target.removeItem(name); else target.setItem(name, storedValue(value));
    } catch {}
  }

  const scriptlets = {
    "set-constant": setConstant,
    "abort-on-property-read": abortOnRead,
    "abort-on-property-write": abortOnWrite,
    "abort-current-inline-script": abortCurrentInlineScript,
    "abort-on-stack-trace": abortOnStackTrace,
    "prevent-fetch": preventFetch,
    "prevent-xhr": preventXhr,
    "prevent-window-open": preventWindowOpen,
    "prevent-addEventListener": preventAddEventListener,
    "prevent-setTimeout": (search, delay) => preventTimer("setTimeout", search, delay),
    "prevent-setInterval": (search, delay) => preventTimer("setInterval", search, delay),
    "adjust-setTimeout": (search, interval, boost) => adjustTimer("setTimeout", search, interval, boost),
    "adjust-setInterval": (search, interval, boost) => adjustTimer("setInterval", search, interval, boost),
    "prevent-element-src-loading": preventElementSrcLoading,
    "prevent-requestAnimationFrame": preventRequestAnimationFrame,
    "prevent-eval-if": preventEvalIf,
    "json-prune": jsonPrune,
    "remove-attr": removeAttr,
    "remove-class": removeClass,
    "set-attr": setAttr,
    "remove-node-text": removeNodeText,
    "set-cookie": setCookie,
    "set-local-storage-item": (name, value) => setStorageItem("localStorage", name, value),
    "set-session-storage-item": (name, value) => setStorageItem("sessionStorage", name, value),
  };

  for (const [name, args] of rules) {
    try { scriptlets[name]?.(...args); } catch {}
  }
})();
