(() => {
  "use strict";

  const limit = 25;
  const hiddenElements = new Map();
  const temporary = new Set();
  let remembered = new Set();
  let savedRules = [];
  const marker = "data-capiguard-hidden-" + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  const protectedElements = "html, body, head, script, style, link, meta, dialog, form, input, select, textarea";
  let maskingSheet;
  let cancelSelection;

  const tagPattern = /^(?:a|article|aside|div|figure|footer|iframe|img|ins|li|p|section|span|video)$/;
  const tokenPattern = /^[A-Za-z_][A-Za-z0-9_-]{1,63}$/;
  const protectedArea = "form, dialog, [role='dialog'], [contenteditable]";
  const selectorFor = ({ tag, kind, value }) => tag + (kind === "id" ? "#" : ".") + CSS.escape(value);

  function safeRememberedTarget(target) {
    return target instanceof HTMLElement && tagPattern.test(target.localName) &&
      !target.closest(protectedArea) && !target.querySelector(protectedArea);
  }

  function matchingElement(rule) {
    if (!tagPattern.test(rule.tag) || !["id", "class"].includes(rule.kind) || !tokenPattern.test(rule.value)) return null;
    const matches = document.querySelectorAll(selectorFor(rule));
    return matches.length === 1 && safeRememberedTarget(matches[0]) ? matches[0] : null;
  }

  function candidateFor(target) {
    if (!safeRememberedTarget(target)) return null;
    const tag = target.localName;
    const candidates = [{ tag, kind: "id", value: target.id },
      ...[...target.classList].slice(0, 15).map(value => ({ tag, kind: "class", value }))];
    return candidates.find(rule => matchingElement(rule) === target) ?? null;
  }

  function syncHidden() {
    for (const element of temporary) if (!element.isConnected) temporary.delete(element);
    for (const [element, previous] of hiddenElements) {
      if (element.isConnected && (temporary.has(element) || remembered.has(element))) continue;
      unhide(element, previous);
      hiddenElements.delete(element);
    }
    for (const element of temporary) if (!hiddenElements.has(element)) hide(element);
    for (const element of remembered) if (!hiddenElements.has(element)) hide(element);
  }

  function rescanSaved() {
    if (savedRules.length || remembered.size) {
      remembered = new Set(savedRules.map(matchingElement).filter(Boolean));
      syncHidden();
    }
  }

  function setSaved(rules) {
    if (JSON.stringify(savedRules) === JSON.stringify(rules)) return;
    savedRules = rules;
    rescanSaved();
  }

  function count() {
    syncHidden();
    return { total: hiddenElements.size, temporary: temporary.size, saved: remembered.size, configured: savedRules.length };
  }

  function unhide(element, previous) {
    element.removeAttribute(marker);
    if (previous && element.style.getPropertyValue("display") === "none" &&
        element.style.getPropertyPriority("display") === "important") {
      element.style.setProperty("display", previous, "important");
    }
  }

  function restore() {
    cancelSelection?.();
    temporary.clear();
    syncHidden();
  }

  function clear() {
    remembered.clear();
    savedRules = [];
    restore();
    if (maskingSheet) document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== maskingSheet);
  }

  function hide(element) {
    if (!maskingSheet) {
      maskingSheet = new CSSStyleSheet();
      maskingSheet.replaceSync("[" + marker + "] { display: none !important; }");
    }
    if (!document.adoptedStyleSheets.includes(maskingSheet)) {
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, maskingSheet];
    }
    const previous = element.style?.getPropertyPriority("display") === "important"
      ? element.style.getPropertyValue("display") : null;
    if (previous) element.style.setProperty("display", "none", "important");
    element.setAttribute(marker, "");
    hiddenElements.set(element, previous);
  }

  function start(labels, changed, save) {
    if (!document.documentElement) return "pickerUnavailable";
    if (!save && count().temporary >= limit) return "pickerLimit";
    cancelSelection?.();

    const focusBefore = document.activeElement;
    const host = document.createElement("div");
    const shadow = host.attachShadow({ mode: "closed" });
    const ui = new CSSStyleSheet();
    ui.replaceSync(`
      :host { all: initial !important; display: block !important; position: fixed !important;
        inset: 0 !important; z-index: 2147483647 !important; pointer-events: none !important;
        font: 15px/1.4 system-ui, sans-serif !important; color-scheme: dark; }
      .surface { position: absolute; inset: 0; pointer-events: auto; cursor: crosshair; }
      .target { position: absolute; box-sizing: border-box; outline: 2px solid #a7d7cd;
        background: #336e6950; pointer-events: none; }
      .help { position: absolute; inset: auto 1rem 1rem; max-width: 42rem; margin: auto;
        display: flex; align-items: center; justify-content: space-between; gap: 1rem; pointer-events: auto;
        background: #151b1b; color: #fff6e8; padding: .6rem .85rem; border: 1px solid #a7d7cd;
        border-radius: .6rem; box-shadow: 0 .35rem 1.2rem #0008; }
      button { font: inherit; cursor: pointer; background: #a7dcd0; color: #132b29;
        border: 0; border-radius: .35rem; padding: .3rem .75rem; }
      .controls { display: flex; gap: .5rem; }
      button:focus-visible { outline: 2px solid white; outline-offset: 3px; }
      [hidden] { display: none; }
    `);
    shadow.adoptedStyleSheets = [ui];
    const surface = document.createElement("div");
    surface.className = "surface";
    const outline = document.createElement("div");
    outline.className = "target";
    outline.hidden = true;
    const help = document.createElement("div");
    help.className = "help";
    const instruction = document.createElement("span");
    instruction.setAttribute("role", "status");
    instruction.textContent = labels.help;
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = labels.cancel;
    const controls = document.createElement("div");
    controls.className = "controls";
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.textContent = labels.confirm ?? "";
    confirm.hidden = true;
    controls.append(confirm, cancel);
    help.append(instruction, controls);
    shadow.append(surface, outline, help);
    document.documentElement.append(host);

    const controller = new AbortController();
    const { signal } = controller;
    const capture = { capture: true, signal };
    function finish() {
      controller.abort();
      host.remove();
      cancelSelection = undefined;
      if (focusBefore instanceof HTMLElement && focusBefore.isConnected) focusBefore.focus({ preventScroll: true });
    }
    cancelSelection = finish;

    function eligible(element) {
      return element instanceof Element && element !== host && !element.matches(protectedElements)
        && !element.closest("form, dialog") && element.getRootNode() === document && element.getClientRects().length > 0;
    }

    function targetAt(event) {
      surface.style.pointerEvents = "none";
      const candidate = document.elementFromPoint(event.clientX, event.clientY);
      surface.style.pointerEvents = "";
      return candidate;
    }

    function highlight(target) {
      outline.hidden = !eligible(target);
      if (outline.hidden) return;
      const { left, top, width, height } = target.getBoundingClientRect();
      Object.assign(outline.style, {
        left: left + "px", top: top + "px", width: width + "px", height: height + "px"
      });
    }

    let selected;
    function choose(target) {
      if (!eligible(target) || confirm.disabled) return;
      if (!save) {
        temporary.add(target);
        syncHidden();
        finish();
        changed();
        return;
      }
      const rule = candidateFor(target);
      selected = rule && { target, rule };
      confirm.hidden = !rule;
      instruction.textContent = rule ? labels.preview.replace("$1", () => selectorFor(rule)) : labels.unavailable;
      if (rule) {
        highlight(target);
        confirm.focus();
      }
    }

    confirm.addEventListener("click", async () => {
      if (!selected || matchingElement(selected.rule) !== selected.target) {
        selected = null;
        confirm.hidden = true;
        instruction.textContent = labels.unavailable;
        return;
      }
      confirm.disabled = true;
      try {
        const result = await save(selected.rule);
        if (!result?.ok) {
          instruction.textContent = result?.errorKey === "pickerSaveLimit" ? labels.limit : labels.unavailable;
          return;
        }
        if (signal.aborted) return;
        setSaved(result.rules);
        finish();
        changed();
      } catch {
        if (!signal.aborted) instruction.textContent = labels.unavailable;
      } finally {
        confirm.disabled = false;
      }
    }, { signal });

    for (const type of ["pointerdown", "pointerup", "click", "contextmenu"]) {
      shadow.addEventListener(type, (event) => {
        if (event.target !== surface) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (event.type === "click" && event.button === 0) choose(targetAt(event));
      }, capture);
    }
    surface.addEventListener("pointermove", (event) => {
      if (!selected) highlight(targetAt(event));
    }, { signal });
    window.addEventListener("scroll", () => { outline.hidden = true; }, capture);
    window.addEventListener("focusin", (event) => {
      if (!selected) highlight(event.target);
    }, capture);
    window.addEventListener("keydown", (event) => {
      const escape = event.key === "Escape";
      const enter = event.key === "Enter" && eligible(document.activeElement);
      if (!escape && !enter) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (escape) finish();
      else choose(document.activeElement);
    }, capture);
    cancel.addEventListener("click", finish, { signal });
    cancel.focus({ preventScroll: true });
    return null;
  }

  globalThis.capiguardElementPicker = { clear, count, hasSaved: () => savedRules.length > 0, rescanSaved, restore, setSaved, start };
})();
