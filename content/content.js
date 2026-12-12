(() => {
  "use strict";

  const SCRIPT_TYPES = /^(?:(?:text|application)\/(?:javascript|ecmascript)|module)?$/i;
  const INLINE_SIGNATURES = [
    [/\bgtag\s*\(/i, "Google Analytics", "Analytics"],
    [/\bga\s*\(\s*["']create/i, "Google Analytics", "Analytics"],
    [/\bfbq\s*\(/i, "Facebook Pixel", "Social Media"],
    [/\b_hj\s*\(/i, "Hotjar", "Analytics"],
    [/\bmixpanel\.track\s*\(/i, "Mixpanel", "Analytics"],
    [/\bamplitude\.getInstance\s*\(/i, "Amplitude", "Analytics"],
    [/\bheap\.track\s*\(/i, "Heap Analytics", "Analytics"],
    [/\banalytics\.track\s*\(/i, "Segment", "Analytics"],
    [/\bintercomSettings\b/i, "Intercom", "Marketing"],
    [/\bclarity\s*\(/i, "Microsoft Clarity", "Analytics"],
    [/\btwq\s*\(/i, "Twitter Pixel", "Social Media"],
    [/\blintrk\s*\(/i, "LinkedIn Insight", "Social Media"],
    [/\b_hsq\.push\s*\(/i, "HubSpot", "Marketing"],
  ];
  const NETWORK_SIGNATURES = new Map([
    ["google-analytics.com", ["Google Analytics", "Analytics"]],
    ["googletagmanager.com", ["Google Tag Manager", "Analytics"]],
    ["connect.facebook.net", ["Facebook Pixel", "Social Media"]],
    ["pixel.facebook.com", ["Facebook Pixel", "Social Media"]],
    ["hotjar.com", ["Hotjar", "Analytics"]],
    ["mixpanel.com", ["Mixpanel", "Analytics"]],
    ["amplitude.com", ["Amplitude", "Analytics"]],
    ["heapanalytics.com", ["Heap Analytics", "Analytics"]],
    ["segment.com", ["Segment", "Analytics"]],
    ["segment.io", ["Segment", "Analytics"]],
    ["clarity.ms", ["Microsoft Clarity", "Analytics"]],
    ["fullstory.com", ["FullStory", "Analytics"]],
    ["intercom.io", ["Intercom", "Marketing"]],
    ["hs-analytics.net", ["HubSpot", "Marketing"]],
    ["hs-scripts.com", ["HubSpot", "Marketing"]],
    ["doubleclick.net", ["DoubleClick", "Advertising"]],
    ["googlesyndication.com", ["Google Ads", "Advertising"]],
    ["criteo.com", ["Criteo", "Advertising"]],
    ["taboola.com", ["Taboola", "Advertising"]],
    ["outbrain.com", ["Outbrain", "Advertising"]],
  ]);
  const SOURCE_ELEMENTS = "script,img[src],iframe[src]";
  const ROOTS_PER_BATCH = 30;
  const SAVED_SCAN_DELAY_MS = 250;
  const MAX_FILTERED_ELEMENTS = 5000;
  const SCAN_DELAY_MS = 120;

  const picker = globalThis.capiguardElementPicker;
  const youtube = globalThis.capiguardYouTube;
  const sourceRoots = new Set();
  const cosmeticRoots = new Set();
  const filteredElements = new Set();
  const detections = new Map();
  const observer = new MutationObserver(queueMutations);
  let enabled = false;
  let cosmeticEnabled = false;
  let cosmeticSheet;
  let regionalSelectors = [];
  let cosmeticSelector = "";
  let cosmeticAttributes = [];
  let checkSiblings = false;
  let scanTimer;
  let savedScanTimer;
  let reportTimer;
  let reporting = false;
  let failedReport;
  let reportFailures = 0;
  let policyRevision = 0;
  let policyRetry;
  const policyRetryDelays = [150, 500, 1500];
  let lastReport;
  let detectionRevision = 0;

  function domainsFor(hostname) {
    const labels = hostname.toLowerCase().replace(/\.$/, "").split(".");
    return labels.slice(0, Math.max(1, labels.length - 1)).map(
      (_, index) => labels.slice(index).join(".")
    );
  }

  function createCosmeticSheet() {
    const {
      generic = [], domains = {}, exceptions = {}, skipGeneric = [], skipAll = [],
    } = globalThis.capiguardCosmeticRules ?? {};
    const hosts = domainsFor(location.hostname);
    const excluded = new Set(
      ["*", ...hosts].flatMap((host) => Object.hasOwn(exceptions, host) ? exceptions[host] : [])
    );
    const skipAllCosmetics = skipAll.includes("*") || hosts.some((host) => skipAll.includes(host));
    const skipGenericCosmetics = skipGeneric.includes("*") ||
      hosts.some((host) => skipGeneric.includes(host));
    const selectors = skipAllCosmetics ? [] : [
      ...(skipGenericCosmetics ? [] : generic),
      ...hosts.flatMap((host) => Object.hasOwn(domains, host) ? domains[host] : []),
      ...regionalSelectors,
      ...(youtube?.selectors ?? []),
    ];
    const usableSelectors = [...new Set(selectors)].filter(
      (selector) => !excluded.has(selector) && CSS.supports(`selector(${selector})`)
    );
    cosmeticSelector = usableSelectors.join(",");
    cosmeticAttributes = [...new Set(usableSelectors.flatMap(selector =>
      [...selector.matchAll(/\[([\w-]+)/g)].map(match => match[1])))];
    checkSiblings = usableSelectors.some(selector => /[+~](?!=)/.test(selector));
    cosmeticSheet = new CSSStyleSheet();
    cosmeticSheet.replaceSync(
      usableSelectors.map((selector) => `${selector} { display: none !important; }`).join("\n")
    );
  }

  function start() {
    if (cosmeticEnabled) {
      if (!cosmeticSheet) createCosmeticSheet();
      if (cosmeticSelector) document.adoptedStyleSheets = [...document.adoptedStyleSheets, cosmeticSheet];
      queueRoot(cosmeticRoots, document);
    }
    observer.observe(document, {
      attributes: true,
      attributeFilter: cosmeticEnabled
        ? [...new Set(["class", "id", "aria-disabled", "disabled", "href", "hidden", "role", "contenteditable", "src", "type", ...cosmeticAttributes])]
        : ["src", "type"],
      childList: true,
      characterData: true,
      subtree: true,
    });
    queueRoot(sourceRoots, document);
    scheduleScan();
  }

  function stop() {
    observer.disconnect();
    clearTimeout(scanTimer);
    clearTimeout(savedScanTimer);
    clearTimeout(reportTimer);
    scanTimer = savedScanTimer = reportTimer = undefined;
    sourceRoots.clear();
    cosmeticRoots.clear();
    filteredElements.clear();
    lastReport = failedReport = undefined;
    reportFailures = 0;
    if (cosmeticSheet) {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(sheet => sheet !== cosmeticSheet);
    }
  }

  function setPolicy(nextEnabled, nextCosmeticEnabled, nextSelectors = [], savedRules = []) {
    const changed = nextSelectors.length !== regionalSelectors.length ||
      nextSelectors.some((selector, index) => selector !== regionalSelectors[index]);
    if (enabled !== nextEnabled || cosmeticEnabled !== nextCosmeticEnabled || changed) {
      if (enabled) stop();
      if (changed) cosmeticSheet = undefined;
      regionalSelectors = nextSelectors;
      enabled = nextEnabled;
      cosmeticEnabled = nextCosmeticEnabled;
      if (enabled) start();
    }
    if (cosmeticEnabled) picker.setSaved(savedRules);
    else picker.clear();
  }

  function queueRoot(queue, root) {
    if (queue.has(document)) return;
    if (root === document) queue.clear();
    if (root === document || root instanceof Element) queue.add(root);
  }

  function queueMutations(mutations) {
    let savedChanged = false;
    let visualChanged = false;
    for (const { type, target, attributeName, addedNodes, removedNodes } of mutations) {
      if (type === "attributes" && (attributeName === "src" || attributeName === "type")) queueRoot(sourceRoots, target);
      if (target instanceof HTMLScriptElement || type === "characterData" && target.parentElement instanceof HTMLScriptElement) {
        queueRoot(sourceRoots, type === "characterData" ? target.parentElement : target);
      }
      for (const node of addedNodes) queueRoot(sourceRoots, node);
      if (!cosmeticEnabled || type === "characterData") continue;
      visualChanged = true;
      if (type === "attributes") {
        if (["id", "class", "role", "contenteditable"].includes(attributeName)) savedChanged = true;
        queueRoot(cosmeticRoots, checkSiblings ? (target.parentElement ?? target) : target);
      } else if (addedNodes.length || removedNodes.length) {
        savedChanged = true;
        if (checkSiblings) queueRoot(cosmeticRoots, target);
        else for (const node of addedNodes) queueRoot(cosmeticRoots, node);
      }
    }
    if (sourceRoots.size || cosmeticRoots.size || visualChanged) scheduleScan();
    if (savedChanged && picker.hasSaved() && savedScanTimer === undefined) {
      savedScanTimer = setTimeout(() => {
        savedScanTimer = undefined;
        picker.rescanSaved();
        reportActivity();
      }, SAVED_SCAN_DELAY_MS);
    }
  }

  function scheduleScan() {
    if (scanTimer === undefined) scanTimer = setTimeout(scan, SCAN_DELAY_MS);
  }

  function takeRoots(queue) {
    const batch = [];
    for (const root of queue) {
      queue.delete(root);
      if (root.isConnected) batch.push(root);
      if (batch.length >= ROOTS_PER_BATCH) break;
    }
    return batch.filter(root => !batch.some(other => root !== other && other.contains(root)));
  }

  function eachMatch(root, selector, inspect) {
    if (root instanceof Element && root.matches(selector)) inspect(root);
    for (const match of root.querySelectorAll(selector)) inspect(match);
  }

  function recordDetection(name, category, host) {
    if (!detections.has(name)) {
      detections.set(name, { name, category, domains: [] });
      detectionRevision += 1;
    }
    const { domains } = detections.get(name);
    if (host && domains.length < 8 && !domains.includes(host)) {
      domains.push(host);
      detectionRevision += 1;
    }
  }

  function inspectSource(element) {
    const src = element.getAttribute("src");
    if (src !== null) {
      try {
        const url = new URL(src, document.baseURI);
        if (url.protocol !== "https:" && url.protocol !== "http:") return;
        for (const domain of domainsFor(url.hostname)) {
          const signature = NETWORK_SIGNATURES.get(domain);
          if (signature) {
            recordDetection(...signature, url.hostname);
            return;
          }
        }
        if (
          (url.hostname === "facebook.com" || url.hostname.endsWith(".facebook.com")) &&
          (url.pathname === "/tr" || url.pathname === "/tr/")
        ) {
          recordDetection("Facebook Pixel", "Social Media", url.hostname);
        }
      } catch {
        // Ignore malformed attributes.
      }
    } else if (element instanceof HTMLScriptElement && SCRIPT_TYPES.test(element.type.trim())) {
      const script = element.textContent.slice(0, 32_768);
      for (const [pattern, name, category] of INLINE_SIGNATURES) {
        if (!detections.has(name) && pattern.test(script)) recordDetection(name, category);
      }
    }
  }

  function scan() {
    scanTimer = undefined;
    if (!enabled) return;
    for (const root of takeRoots(sourceRoots)) eachMatch(root, SOURCE_ELEMENTS, inspectSource);
    if (cosmeticEnabled) {
      const roots = takeRoots(cosmeticRoots);
      for (const element of filteredElements) {
        if (!element.isConnected || roots.some(root => root.contains(element))) filteredElements.delete(element);
      }
      for (const root of roots) {
        if (cosmeticSelector) eachMatch(root, cosmeticSelector, element => {
          if (filteredElements.size < MAX_FILTERED_ELEMENTS) filteredElements.add(element);
        });
      }
      youtube?.skipAdIfAvailable();
    }
    if (sourceRoots.size || cosmeticRoots.size) scheduleScan();
    reportActivity();
  }

  function sameReport(a, b) {
    return a?.hidden === b.hidden && a.manualHidden === b.manualHidden &&
      a.temporaryHidden === b.temporaryHidden && a.detectionRevision === b.detectionRevision;
  }

  function reportActivity() {
    if (!enabled || reporting || reportTimer !== undefined) return;
    const { total: manualHidden, temporary: temporaryHidden } = picker.count();
    const next = { hidden: filteredElements.size, manualHidden, temporaryHidden, detectionRevision };
    if (sameReport(lastReport, next)) return;
    if (!sameReport(failedReport, next)) reportFailures = 0;
    if (reportFailures >= 4) return;
    reporting = true;
    const revision = policyRevision;
    chrome.runtime.sendMessage({
      action: "content:report", detections: [...detections.values()],
      hidden: next.hidden, manualHidden, temporaryHidden,
    }).then(reply => {
      if (!reply?.ok) throw new Error("Activity was not recorded");
      if (revision === policyRevision) {
        lastReport = next;
        failedReport = undefined;
        reportFailures = 0;
      }
    }).catch(() => {
      if (enabled && revision === policyRevision) {
        failedReport = next;
        reportFailures++;
        reportTimer = setTimeout(() => {
          reportTimer = undefined;
          reportActivity();
        }, 250 * 2 ** (reportFailures - 1));
      }
    }).finally(() => {
      reporting = false;
      reportActivity();
    });
  }

  function refreshPolicy() {
    clearTimeout(policyRetry);
    const revision = ++policyRevision;
    requestPolicy(revision, 0);
  }

  function requestPolicy(revision, attempt) {
    chrome.runtime.sendMessage({ action: "content:getPolicy" }).then((policy) => {
      if (revision !== policyRevision) return;
      if (!policy?.ok || typeof policy.enabled !== "boolean" || typeof policy.cosmeticEnabled !== "boolean") {
        throw new Error("Site policy unavailable");
      }
      setPolicy(policy.enabled, policy.cosmeticEnabled, policy.regionalSelectors, policy.savedRules);
      if (enabled) {
        lastReport = failedReport = undefined;
        reportFailures = 0;
        reportActivity();
      }
    }).catch(() => {
      if (revision === policyRevision && attempt < policyRetryDelays.length) {
        policyRetry = setTimeout(() => requestPolicy(revision, attempt + 1), policyRetryDelays[attempt]);
      }
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id) return;
    if (message?.action === "content:ruleStatus") {
      const { saved, configured } = picker.count();
      reply({ saved, configured, cosmeticEnabled });
      return;
    }
    if (message?.action === "content:pickerStart") {
      const save = message.remember ? rule => chrome.runtime.sendMessage({ action: "content:saveElement", rule }) : null;
      const errorKey = cosmeticEnabled ? picker.start(message.labels, reportActivity, save) : "pickerUnavailable";
      reply(errorKey ? { errorKey } : { ok: true });
      return;
    }
    if (message?.action === "content:pickerRestore") {
      picker.restore();
      reportActivity();
      reply({ ok: true });
      return;
    }
    if (message?.action !== "content:policy" || typeof message.enabled !== "boolean") return;
    policyRevision += 1;
    clearTimeout(policyRetry);
    setPolicy(message.enabled, message.cosmeticEnabled, message.regionalSelectors, message.savedRules);
    reportActivity();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) refreshPolicy();
  });
  document.addEventListener("resume", refreshPolicy);
  refreshPolicy();
})();
