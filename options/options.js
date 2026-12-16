import { mountSeasonalRibbon } from "../utils/seasonal-ribbon.js";
import { loadLanguage, localizePage, message } from "../utils/i18n.js";

import { normalizeIconStyle, seasonalIconSetting } from "../background/seasonal-icons.js";

const savedLanguage = await loadLanguage();
localizePage();
mountSeasonalRibbon();

const byId = (id) => document.getElementById(id);
const seasonalMotion = byId("seasonalMotion");
seasonalMotion.addEventListener("click", () => {
  const paused = byId("seasonalRibbon").toggleAttribute("data-motion-paused");
  seasonalMotion.textContent = message(paused ? "seasonalResumeMotion" : "seasonalPauseMotion");
});
const globalProtection = byId("globalProtection");
const classification = byId("classifyCookies");
const level = byId("privacyLevel");
const language = byId("interfaceLanguage");
const levelHelp = byId("levelHelp");
const regional = byId("regionalProtection");
const resetPauses = byId("resetPauses");
const pausedSites = byId("pausedSites");
const pausedSummary = byId("pausedSummary");
const siteLevelsList = byId("siteLevels");
let savingProtection = false;
const listDateFormat = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "medium", timeZone: "UTC" });
function status(element, text, tone = "") {
  element.textContent = text;
  element.dataset.tone = tone;
}

async function request(action, fields = {}) {
  const response = await chrome.runtime.sendMessage({ action, ...fields });
  if (!response?.ok) throw new Error(message(response?.errorKey ?? "errorNoResponse"));
  return response;
}

async function loadProtection() {
  const { protection } = await request("settings:get");
  renderProtection(protection);
}

function renderProtection(protection) {
  globalProtection.checked = protection.enabled;
  globalProtection.indeterminate = protection.partial;
  classification.checked = protection.classifyCookies;
  regional.checked = protection.regionalPreferred;
  level.value = protection.privacyLevelPreferred;
  levelHelp.textContent = message("help_" + level.value);
  level.disabled = false;
  globalProtection.disabled = false;
  classification.disabled = false;
  regional.disabled = false;
  resetPauses.disabled = protection.pausedSites.length === 0;
  pausedSummary.textContent = message("pausedSitesCount", String(protection.pausedSites.length));
  byId("pausedEmpty").hidden = protection.pausedSites.length !== 0;
  const levels = Object.entries(protection.siteLevels).sort(([a], [b]) => a.localeCompare(b));
  byId("siteLevelsEmpty").hidden = levels.length !== 0;
  siteLevelsList.replaceChildren(...levels.map(([domain, chosen], index) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    label.textContent = domain + " · " + message("level_" + chosen);
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "button quiet";
    reset.textContent = message("resetSiteLevel");
    reset.setAttribute("aria-label", message("resetDomainLevel", domain));
    reset.addEventListener("click", async () => {
      await changeProtection("settings:resetSiteLevel", { domain }, message("siteLevelReset"));
      const remaining = siteLevelsList.querySelectorAll("button");
      (remaining[index] ?? remaining[index - 1] ?? byId("siteLevelsSummary")).focus();
    });
    item.append(label, reset);
    return item;
  }));
  pausedSites.replaceChildren(...protection.pausedSites.map((site, index) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = site;
    const resume = document.createElement("button");
    resume.type = "button";
    resume.className = "button quiet";
    resume.textContent = message("resume");
    resume.setAttribute("aria-label", message("resumeDomain", site));
    resume.addEventListener("click", async () => {
      await changeProtection("settings:resumeSite", { domain: site }, message("resumedDomain", site));
      const remaining = pausedSites.querySelectorAll("button");
      (remaining[index] ?? remaining[index - 1] ?? pausedSummary).focus();
    });
    item.append(name, resume);
    return item;
  }));
}

async function changeProtection(action, fields, confirmation) {
  if (savingProtection) return;
  savingProtection = true;
  globalProtection.disabled = true;
  classification.disabled = true;
  regional.disabled = true;
  level.disabled = true;
  resetPauses.disabled = true;
  for (const button of document.querySelectorAll("#pausedSites button, #siteLevels button")) button.disabled = true;
  const target = byId("protectionStatus");
  try {
    const { protection } = await request(action, fields);
    if (protection) renderProtection(protection);
    else await loadProtection();
    status(target, confirmation, "good");
  } catch (error) {
    await loadProtection().catch(() => {});
    status(target, error.message, "warn");
  } finally {
    savingProtection = false;
  }
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.siteLevels && !savingProtection) {
    void loadProtection().catch(error => status(byId("protectionStatus"), error.message, "warn"));
  }
});

async function showListDate(id, path, key) {
  const element = byId(id);
  try {
    const response = await fetch(chrome.runtime.getURL(path));
    if (!response.ok) throw new Error("Lista no disponible.");
    const metadata = await response.json();
    element.textContent = listDateFormat.format(new Date(metadata[key]));
  } catch {
    element.textContent = message("dateUnavailable");
  }
}

language.value = savedLanguage;
language.disabled = false;
language.addEventListener("change", async () => {
  language.disabled = true;
  try {
    await chrome.storage.local.set({ interfaceLanguage: language.value });
    location.reload();
  } catch {
    language.value = savedLanguage;
    language.disabled = false;
    status(byId("languageStatus"), message("languageSaveError"), "warn");
  }
});

const seasonalIcon = byId("seasonalIconStyle");
const seasonalNotice = byId("seasonalIconStatus");
const showIconError = () => status(seasonalNotice, message("seasonalIconError"), "warn");
let savedIconStyle;
chrome.storage.local.get(seasonalIconSetting).then(preferences => {
  savedIconStyle = normalizeIconStyle(preferences[seasonalIconSetting]);
  seasonalIcon.value = savedIconStyle;
  seasonalIcon.disabled = false;
}).catch(showIconError);
seasonalIcon.addEventListener("change", async () => {
  const style = seasonalIcon.value;
  seasonalIcon.disabled = true;
  try {
    await chrome.storage.local.set({ [seasonalIconSetting]: style });
    savedIconStyle = style;
    status(seasonalNotice, message("seasonalIconSaved"), "good");
  } catch {
    seasonalIcon.value = savedIconStyle;
    showIconError();
  } finally {
    seasonalIcon.disabled = false;
  }
});

const { version } = chrome.runtime.getManifest();
byId("version").textContent = version;
const brandNote = byId("brandNote");
brandNote.hidden = brandNote.dataset.version !== version;
globalProtection.addEventListener("change", () => void changeProtection("settings:global", {
  enabled: globalProtection.checked
}, message(globalProtection.checked ? "protectionEnabled" : "protectionPaused")));
level.addEventListener("change", () => void changeProtection("settings:level", {
  level: level.value
}, message("levelSaved")));
regional.addEventListener("change", () => void changeProtection("settings:regional", {
  enabled: regional.checked
}, message(regional.checked ? "regionalEnabled" : "regionalDisabled")));
classification.addEventListener("change", () => void changeProtection("settings:classification", {
  enabled: classification.checked
}, message("preferenceSaved")));
resetPauses.addEventListener("click", () => void changeProtection("settings:resetPauses", {}, message("allSitesResumed")));
void showListDate("easyListDate", "rules/easylist.lock.json", "revisionUtc");
void showListDate("regionalListDate", "rules/adguard-es-pt/source.json", "revisionUtc");
void showListDate("trackingListDate", "rules/adguard-tracking/source.json", "revisionUtc");
void showListDate("phishListDate", "reputation/source.json", "snapshotDate");
void loadProtection().catch((error) => status(byId("protectionStatus"), error.message, "warn"));
