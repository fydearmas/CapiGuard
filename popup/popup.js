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
const listNames = { easylist: "EasyList", easyprivacy: "EasyPrivacy", tracker_rules: "CapiGuard", adguard_es_pt: message("regionalName"),
  adguard_tracking: "AdGuard Tracking Protection", privacy_medium: message("level_medium"), privacy_severe: message("level_severe") };
const categories = {
  Analytics: message("analytics"), "Social Media": message("social"),
  Advertising: message("advertising"), Marketing: message("trackerMarketing")
};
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
const siteLevel = byId("siteLevel");
const copyCleanLink = byId("copyCleanLink");
const cleanLinkFallback = byId("cleanLinkFallback");
const reportDialog = byId("reportDialog");
const reportDomain = byId("reportIncludeDomain");
const listMetadata = [
  ["EasyList / EasyPrivacy", "rules/easylist.lock.json", "revisionUtc"],
  [message("regionalName"), "rules/adguard-es-pt/source.json", "revisionUtc"],
  ["PhishDestroy", "reputation/source.json", "snapshotDate"],
  ["AdGuard Tracking Protection", "rules/adguard-tracking/source.json", "revisionUtc"]
];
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
  siteLevel.disabled = busy || !snapshot?.site;
  copyCleanLink.disabled = busy;
  byId("openReport").disabled = busy;
  byId("startPicker").disabled = busy;
  byId("restorePicker").disabled = busy;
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
  byId("troubleshooting").hidden = !site;
  byId("elementActions").hidden = !site?.filtering;
  visitPause.hidden = !site?.filtering;
  byId("visitHelp").hidden = !site?.filtering;
  copyCleanLink.hidden = !site?.cleanLinkAvailable;
  cleanLinkFallback.hidden = true;
  cleanLinkFallback.value = "";
  const protectionStatus = byId("protectionStatus");
  if (protection.partial) status(protectionStatus, message("protectionPartial"), "warn");
  else if (!protection.enabled) status(protectionStatus, message("pausedGlobal"), "warn");
  else if (site?.pause) status(protectionStatus, message("pausedSite"), "warn");
  else if (site?.visitPaused) status(protectionStatus, message("pausedTab"), "warn");
  else status(protectionStatus, message("active"), "good");
  byId("phishingActive").hidden = !protection.enabled || !(site?.pause || site?.visitPaused);
  const currentLevel = byId("currentLevel");
  currentLevel.hidden = !protection.enabled;
  currentLevel.textContent = message("currentLevel", message("level_" + (site?.level ?? protection.privacyLevel)));
  byId("resourceExceptions").hidden = !site?.filtering || site.level !== "severe";
  if (!site) return;
  siteLevel.value = site.levelOverride?.domain === site.host ? site.levelOverride.level : "";
  const inherited = site.levelOverride?.domain && site.levelOverride.domain !== site.host;
  byId("siteLevelHelp").textContent = inherited
    ? message("siteLevelInherited", site.levelOverride.domain)
    : message("siteLevelHelp");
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
  const grouped = Map.groupBy(site.detections, ({ category }) => category);
  const collator = new Intl.Collator(document.documentElement.lang);
  const categoryLabel = key => Object.hasOwn(categories, key) ? categories[key] : message("trackerOther");
  byId("trackerList").replaceChildren(...[...grouped].sort(([a], [b]) =>
    collator.compare(categoryLabel(a), categoryLabel(b))).map(([category, trackers]) => {
    const section = document.createElement("section");
    const heading = document.createElement("h3");
    heading.textContent = categoryLabel(category) + " · " + trackers.length;
    const rows = document.createElement("ul");
    rows.className = "data-list";
    rows.append(...trackers.map(({ name, domains }) =>
      createRow(name, domains?.length ? domains.join(", ") : message("pageCode"))));
    section.append(heading, rows);
    return section;
  }));
  byId("restorePicker").hidden = !site.manualHidden;
  byId("restorePicker").textContent = message("pickerRestore", String(site.manualHidden));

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

byId("startPicker").addEventListener("click", () => void operate(async () => {
  await request("popup:pickerStart", {
    expected: currentDocument(),
    labels: { help: message("pickerHelp"), cancel: message("cancel") }
  });
  window.close();
}));
byId("restorePicker").addEventListener("click", () => void operate(async () => {
  await request("popup:pickerRestore", { expected: currentDocument() });
  byId("restorePicker").hidden = true;
  byId("startPicker").focus();
  status(byId("notice"), message("pickerRestored"), "good");
}));

siteLevel.addEventListener("change", () => void operate(async () => {
  const previous = snapshot.site;
  try {
    await request("popup:siteLevel", { expected: currentDocument(), level: siteLevel.value || null });
    await load();
  } catch (error) {
    siteLevel.value = previous.levelOverride?.domain === previous.host ? previous.levelOverride.level : "";
    throw error;
  }
  status(byId("notice"), message("reloadToApply"));
}));

copyCleanLink.addEventListener("click", () => void operate(async () => {
  const { url } = await request("popup:cleanLink", { expected: currentDocument() });
  if (!url) throw new Error(message("noCleanLink"));
  cleanLinkFallback.hidden = true;
  cleanLinkFallback.value = "";
  try {
    await navigator.clipboard.writeText(url);
    status(byId("notice"), message("cleanLinkCopied"), "good");
  } catch {
    cleanLinkFallback.value = url;
    cleanLinkFallback.hidden = false;
    cleanLinkFallback.select();
    status(byId("notice"), message("reportCopyFallback"), "warn");
  }
}));

function renderReport(response, dates) {
  const { site, protection } = response;
  const protectionStatus = protection.partial ? "protectionPartial" : !protection.enabled ? "pausedGlobal"
    : site.pause ? "pausedSite" : site.visitPaused ? "pausedTab" : "active";
  const rows = [
    "CapiGuard " + chrome.runtime.getManifest().version,
    message("currentLevel", message("level_" + site.level)),
    message("protection") + " · " + message(protectionStatus),
    ...dates.map(([name, date]) => name + " · " + date)
  ];
  if (reportDomain.checked) rows.push(message("reportDomain", site.host));
  byId("reportPreview").value = rows.join("\n");
}

let reportData;
reportDomain.addEventListener("change", () => renderReport(...reportData));
byId("openReport").addEventListener("click", () => void operate(async () => {
  const source = snapshot;
  const dates = await Promise.all(listMetadata.map(async ([name, path, field]) => {
    try {
      const result = await fetch(chrome.runtime.getURL(path));
      if (!result.ok) throw new Error("metadata");
      const metadata = await result.json();
      return [name, new Date(metadata[field]).toISOString().slice(0, 10)];
    } catch {
      return [name, message("dateUnavailable")];
    }
  }));
  reportData = [source, dates];
  reportDomain.checked = false;
  status(byId("reportStatus"), "");
  renderReport(...reportData);
  reportDialog.showModal();
}));
byId("copyReport").addEventListener("click", async () => {
  const reportStatus = byId("reportStatus");
  try {
    await navigator.clipboard.writeText(byId("reportPreview").value);
    status(reportStatus, message("reportCopied"), "good");
  } catch {
    byId("reportPreview").select();
    status(reportStatus, message("reportCopyFallback"), "warn");
  }
});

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
