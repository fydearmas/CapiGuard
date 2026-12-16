import { seasonalIconSetting } from "../background/seasonal-icons.js";

export function mountSeasonalRibbon() {
  const ribbon = document.getElementById("seasonalRibbon");
  const illustration = ribbon.querySelector(".seasonal-scene");
  let revision = 0;

  async function render() {
    const current = ++revision;
    try {
      const state = await chrome.runtime.sendMessage({ action: "ui:seasonalRibbon" });
      if (current !== revision || !state?.ok) return;
      ribbon.hidden = !state.visible;
      illustration.classList.toggle("is-animated", state.animate &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch {
      // The decoration stays hidden if the extension was reloaded.
    }
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[seasonalIconSetting]) void render();
  });
  void render();
}
