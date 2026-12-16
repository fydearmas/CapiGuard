// CapiGuard · neutral replacement for AdSense's loader. MIT License.
(function () {
  "use strict";
  const queue = Array.isArray(window.adsbygoogle) ? window.adsbygoogle : [];
  const adsbygoogle = { loaded: true, push() {} };
  try {
    Object.defineProperty(window, "adsbygoogle", { configurable: true, get: () => adsbygoogle, set() {} });
  } catch {
    window.adsbygoogle = adsbygoogle;
  }
  queue.length = 0;
  // Collapse the empty slots the page already reserved.
  for (const slot of document.querySelectorAll("ins.adsbygoogle")) {
    slot.setAttribute("data-adsbygoogle-status", "done");
    slot.style.setProperty("display", "none", "important");
  }
})();
