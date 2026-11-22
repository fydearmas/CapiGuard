import { loadLanguage, localizePage, message } from "../utils/i18n.js";

await loadLanguage();
localizePage();

const byId = (id) => document.getElementById(id);
const labels = {
  "insecure-http": message("riskInsecure"),
  "internationalized-domain": message("riskInternational"),
  "lookalike-domain": message("riskLookalike"),
  "known-threat": message("riskLocalMatch")
};
const riskExplanation = {
  known: message("riskKnownHelp"),
  unavailable: message("riskUnavailableHelp"),
  review: message("riskReviewHelp"),
  none: message("riskNoneHelp")
};
const listNames = { easylist: "EasyList", easyprivacy: "EasyPrivacy", tracker_rules: "Ghost Cookie", adguard_es_pt: message("regionalName"),
  privacy_medium: message("level_medium"), privacy_severe: message("level_severe") };
const categories = { Analytics: message("analytics"), "Social Media": message("social"), Advertising: message("advertising") };
const resourceForm = byId("resourceForm");
const resourceDomain = byId("resourceDomain");
const activityTab = byId("tabActivity");
const cookiesTab = byId("tabCookies");
const sitePause = byId("sitePause");
const siteResumeReload = byId("siteResumeReload");
const visitPause = byId("visitPause");
const visitResume = byId("visitResume");
const bulk = byId("clearAllCookies");
const refresh = byId("refresh");
const confirmCookies = byId("confirmCookies");
let snapshot;
let busy = false;

function status(element, text, tone = "") {
  element.textContent = text;
  element.dataset.tone = tone;
}

async function request(action, fields = {}) {
  const response = await chrome.runtime.sendMessage({ action, ...fields });
  if (!response?.ok) {
    throw new Error(message(response?.errorKey ?? "errorNoResponse"));
  }
  return response;
}

function updateButtons() {
  refresh.disabled = busy;
  sitePause.disabled = busy;
  siteResumeReload.disabled = busy;
  visitPause.disabled = busy;
  visitResume.disabled = busy;
  bulk.disabled = busy || !snapshot?.site?.cookies?.length;
  resourceDomain.disabled = busy;
  byId("allowResource").disabled = busy;
  for (const button of document.querySelectorAll("#cookiesList button, #allowedResources button")) button.disabled = busy;
}

function createRow(title, subtitle) {
  const item = document.createElement("li");
  const info = document.createElement("div");
  const name = document.createElement("span");
  name.textContent = title;
  const extra = document.createElement("span");
  extra.className = "subline";
  extra.textContent = subtitle;
  info.append(name, extra);
  item.append(info);
  return item;
}

function render(response) {
  snapshot = response;
  const { site, protection } = response;
  byId("currentSite").textContent = site?.host || message("noActivePage");
  byId("siteDetails").hidden = !site;
  sitePause.hidden = !site || !protection.enabled || site.visitPaused;
  siteResumeReload.hidden = sitePause.hidden || !site?.pause;
  visitResume.hidden = !protection.enabled || !site?.visitPaused || Boolean(site.pause);
  byId("troubleshooting").hidden = !site?.filtering;
  const protectionStatus = byId("protectionStatus");
  if (protection.partial) status(protectionStatus, message("protectionPartial"), "warn");
  else if (!protection.enabled) status(protectionStatus, message("pausedGlobal"), "warn");
  else if (site?.pause) status(protectionStatus, message("pausedSite"), "warn");
  else if (site?.visitPaused) status(protectionStatus, message("pausedTab"), "warn");
  else status(protectionStatus, message("active"), "good");
  byId("phishingActive").hidden = !protection.enabled || !(site?.pause || site?.visitPaused);
  const currentLevel = byId("currentLevel");
  currentLevel.hidden = !protection.enabled;
  currentLevel.textContent = message("currentLevel", message("level_" + protection.privacyLevel));
  byId("resourceExceptions").hidden = !site?.filtering || protection.privacyLevel !== "severe";
  if (!site) return;
  renderResourceExceptions(site.resourceExceptions);

  sitePause.textContent = site.pause && site.pause !== site.host ? message("resumeDomain", site.pause)
    : site.pause ? message("resumeSite") : message("sitePause");
  const blocked = byId("trackersBlocked");
  blocked.textContent = site.blocked ?? message("noData");
  blocked.parentElement.toggleAttribute("data-unavailable", site.blocked === null);
  byId("blockCountStale").hidden = !site.blockCountStale;
  blocked.title = site.blocked === null ? message("noDataHelp")
    : site.blockCountStale ? message("staleDataHelp") : "";
  byId("trackersDetected").textContent = site.detections.length;
  byId("elementsHidden").textContent = site.hidden;
  byId("cookiesCount").textContent = site.cookies?.length ?? "—";

  byId("activityExplanation").textContent = site.filtering
    ? message("activityHelp")
    : message("activityPaused");
  const sources = Object.entries(listNames)
    .filter(([id]) => site.blockSources?.[id] > 0)
    .map(([id, name]) => `${name} ${site.blockSources[id]}`);
  const blockSources = byId("blockSources");
  blockSources.textContent = sources.length ? message("blocksByList", sources.join(" · ")) : "";
  blockSources.hidden = !sources.length;

  const { threat, indicators } = site.reputation;
  const risk = byId("riskStatus");
  if (threat === "known") status(risk, message("siteReported"), "bad");
  else if (threat === "unavailable") status(risk, message("riskUnavailable"), "warn");
  else if (indicators.length) status(risk, message("riskReview"), "warn");
  else status(risk, message("riskNone"));
  const riskKey = threat === "none" && indicators.length ? "review" : threat;
  byId("riskExplanation").textContent = riskExplanation[riskKey];
  byId("riskIndicators").replaceChildren(...indicators.filter((key) => labels[key]).map((key) => {
    const item = document.createElement("li");
    item.textContent = labels[key];
    return item;
  }));

  byId("trackerEmpty").hidden = site.detections.length > 0;
  byId("trackerEmpty").textContent = site.filtering
    ? message("noTrackers")
    : message("trackerPaused");
  byId("trackerList").replaceChildren(...site.detections.map(({ name, category, domains }) => {
    const source = domains?.length ? domains.join(", ") : message("pageCode");
    return createRow(name, `${categories[category] ?? category} · ${source}`);
  }));

  byId("cookieEmpty").hidden = Boolean(site.cookies?.length);
  byId("cookieEmpty").textContent = site.cookies ? message("noCookies") : message("cookiesUnavailable");
  byId("cookiesList").replaceChildren(...(site.cookies ?? []).map((cookie) => {
    const parts = [cookie.domain + cookie.path, cookie.category && message("cookie_" + cookie.category), cookie.partitioned && message("partitioned")];
    const row = createRow(cookie.name, parts.filter(Boolean).join(" · "));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button danger";
    remove.textContent = message("delete");
    remove.setAttribute("aria-label", message("deleteCookieName", cookie.name));
    remove.addEventListener("click", () => void deleteCookies(cookie.id));
    row.append(remove);
    return row;
  }));
}

function renderResourceExceptions(domains) {
  byId("allowedResources").replaceChildren(...domains.map((domain) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = domain;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button quiet";
    remove.textContent = message("revokeResource");
    remove.setAttribute("aria-label", message("revokeResourceDomain", domain));
    remove.addEventListener("click", () =>
      void operate(() => updateResourceException(domain, false)).then(() => resourceDomain.focus()));
    item.append(name, remove);
    return item;
  }));
}

async function updateResourceException(domain, allow) {
  await request("popup:resourceException", { expected: currentDocument(), domain, allow });
  await load();
  status(byId("notice"), message("reloadToApply"));
}

async function load() {
  render(await request("popup:get"));
}

async function operate(work) {
  if (busy) return;
  const focus = document.activeElement;
  busy = true;
  updateButtons();
  status(byId("notice"), "");
  try {
    await work();
  } catch (error) {
    status(byId("notice"), error.message, "warn");
  } finally {
    busy = false;
    updateButtons();
    if (focus instanceof HTMLButtonElement && document.activeElement === document.body) focus.focus();
  }
}

function currentDocument() {
  const { tabId, documentId } = snapshot.site;
  return { tabId, documentId };
}

async function deleteCookies(id) {
  return operate(async () => {
    const result = await request("popup:clearCookies", { expected: currentDocument(), id });
    await load();
    const detail = result.removed === 1 ? message("oneCookieRemoved") : message("cookiesRemoved", String(result.removed));
    status(byId("notice"), result.remaining ? detail + " " + message("cookiesRemaining", String(result.remaining)) : detail,
      result.remaining ? "warn" : "good");
    cookiesTab.focus();
  });
}

function selectTab(tab) {
  for (const current of [activityTab, cookiesTab]) {
    const selected = current === tab;
    current.setAttribute("aria-selected", String(selected));
    current.tabIndex = selected ? 0 : -1;
    byId(current.getAttribute("aria-controls")).hidden = !selected;
  }
}

for (const tab of [activityTab, cookiesTab]) {
  tab.addEventListener("click", () => selectTab(tab));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const destination = event.key === "Home" ? activityTab
      : event.key === "End" ? cookiesTab : tab === activityTab ? cookiesTab : activityTab;
    selectTab(destination);
    destination.focus();
  });
}

byId("openSettings").addEventListener("click", () => void chrome.runtime.openOptionsPage());
refresh.addEventListener("click", () => void operate(load));
for (const button of [sitePause, siteResumeReload]) {
  button.addEventListener("click", () => void operate(async () => {
    const { reloaded } = await request("popup:sitePause", {
      paused: !snapshot.site.pause, reload: button === siteResumeReload, expected: currentDocument()
    });
    if (reloaded) {
      window.close();
      return;
    }
    await load();
    status(byId("notice"), message("reloadToApply"));
  }));
}
for (const button of [visitPause, visitResume]) {
  button.addEventListener("click", () => void operate(async () => {
    await request("popup:troubleshoot", { expected: currentDocument() });
    window.close();
  }));
}
resourceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void operate(async () => {
    await updateResourceException(resourceDomain.value, true);
    resourceForm.reset();
  });
});
bulk.addEventListener("click", () => {
  confirmCookies.returnValue = "";
  confirmCookies.showModal();
});
confirmCookies.addEventListener("close", () => {
  if (confirmCookies.returnValue === "delete") void deleteCookies(null);
});
void operate(load);
