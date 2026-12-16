// Derived from The EasyList authors (https://easylist.to/), CC BY-SA 3.0. See THIRD_PARTY_NOTICES.md.
(() => {
  const key = "__capiguardScriptletQueue";
  const queue = Object.getOwnPropertyDescriptor(window, key)?.value ?? [];
  Object.defineProperty(window, key, { value: queue, configurable: true });
  queue.push([["prevent-addEventListener",["mouseup","sendClickEvent"],["search.rakuten.co.jp"],[]],["set-constant",["OfflineAudioContext","undefined"],["aliexpress.com","aliexpress.ru","aliexpress.us"],[]],["set-constant",["executeImpressionTicketTracking","noopFunc"],["ekitan.com"],[]],["set-constant",["initHomesTracking","noopFunc"],["ekitan.com"],[]],["set-constant",["navigator.bluetooth","undefined"],["aliexpress.com","aliexpress.ru","aliexpress.us"],[]],["set-constant",["ncbi.sg","{}"],["ncbi.nlm.nih.gov"],[]],["set-constant",["ncbi.sg.ping","noopFunc"],["ncbi.nlm.nih.gov"],[]]]);
})();
