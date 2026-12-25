import { mountSeasonalRibbon } from "../utils/seasonal-ribbon.js";
import { loadLanguage, localizePage, message } from "../utils/i18n.js";

await loadLanguage();
localizePage();
mountSeasonalRibbon();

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
  adguard_tracking: "AdGuard Tracking Protection", privacy_medium: message("level_medium"), privacy_severe: message("level_severe"), custom_scripts: message("scriptBlockCounter") };
const categories = {
  Analytics: message("analytics"), "Social Media": message("social"),
  Advertising: message("advertising"), Marketing: message("trackerMarketing")
};
const resourceForm = byId("resourceForm");
const resourceDomain = byId("resourceDomain");
const activityTab = byId("tabActivity");
const cookiesTab = byId("tabCookies");
const sitePause = byId("sitePause");
const cosmeticPause = byId("cosmeticPause");
const siteResumeReload = byId("siteResumeReload");
const visitPause = byId("visitPause");
const visitResume = byId("visitResume");
const bulk = byId("clearAllCookies");
const refresh = byId("refresh");
const reloadPage = byId("reloadPage");
const reloadStatus = byId("reloadStatus");
const confirmCookies = byId("confirmCookies");
const siteLevel = byId("siteLevel");
const scriptBlockPath = byId("scriptBlockPath");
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
const launch = new URLSearchParams(location.search);
const liveWindow = launch.has("tab");
if (liveWindow) document.body.dataset.live = "";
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
  reloadPage.disabled = busy || !snapshot?.site;
  siteLevel.disabled = busy || !snapshot?.site;
  scriptBlockPath.disabled = busy;
  byId("addScriptBlock").disabled = busy;
  byId("scriptBlockSelector").disabled = busy;
  byId("saveRulesAndReload").disabled = busy;
  copyCleanLink.disabled = busy;
  byId("openReport").disabled = busy;
  byId("startPicker").disabled = busy;
  byId("rememberPicker").disabled = busy;
  byId("elementSelector").disabled = busy;
  byId("saveElementSelector").disabled = busy;
  byId("restorePicker").disabled = busy;
  sitePause.disabled = busy;
  cosmeticPause.disabled = busy;
  siteResumeReload.disabled = busy;
  visitPause.disabled = busy;
  visitResume.disabled = busy;
  bulk.disabled = busy || !snapshot?.site?.cookies?.length;
  resourceDomain.disabled = busy;
  byId("allowResource").disabled = busy;
  for (const button of document.querySelectorAll("#cookiesList button, #allowedResources button, #savedElementList button, #scriptBlockList button")) button.disabled = busy;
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

const countAnimations = new Map();
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showCount(element, value, animate = false) {
  const running = countAnimations.get(element);
  if (animate && running?.target === value) return;
  if (running) {
    cancelAnimationFrame(running.frame);
    countAnimations.delete(element);
  }
  const start = /^\d+$/.test(element.textContent) ? Number(element.textContent) : null;
  if (!animate || reducedMotion.matches || start === null || !Number.isInteger(value) || value <= start) {
    if (element.textContent !== String(value)) element.textContent = value;
    return;
  }
  const animation = { target: value, frame: 0 };
  const started = performance.now();
  const duration = Math.min(550, 180 + (value - start) * 18);
  const step = (now) => {
    const progress = Math.max(0, Math.min(1, (now - started) / duration));
    const displayed = String(start + Math.floor((value - start) * progress));
    if (element.textContent !== displayed) element.textContent = displayed;
    if (progress < 1) animation.frame = requestAnimationFrame(step);
    else countAnimations.delete(element);
  };
  countAnimations.set(element, animation);
  animation.frame = requestAnimationFrame(step);
}

function render(response, animateCounts = false) {
  snapshot = response;
  const { site, protection } = response;
  byId("currentSite").textContent = site?.host || message("noActivePage");
  byId("siteDetails").hidden = !site;
  reloadPage.hidden = !site;
  sitePause.hidden = !site || !protection.enabled || site.visitPaused;
  siteResumeReload.hidden = sitePause.hidden || !site?.pause;
  visitResume.hidden = !protection.enabled || !site?.visitPaused || Boolean(site.pause);
  byId("troubleshooting").hidden = !site;
  byId("elementActions").hidden = !site?.filtering || site.cosmeticPaused;
  byId("manualElementRule").hidden = byId("elementActions").hidden;
  cosmeticPause.hidden = !site || (!site.filtering && !site.cosmeticPaused);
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
  byId("scriptBlocks").hidden = !site;
  if (!site) return;
  siteLevel.value = site.levelOverride?.domain === site.host ? site.levelOverride.level : "";
  const inherited = site.levelOverride?.domain && site.levelOverride.domain !== site.host;
  byId("siteLevelHelp").textContent = inherited
    ? message("siteLevelInherited", site.levelOverride.domain)
    : message("siteLevelHelp");
  renderResourceExceptions(site.resourceExceptions);
  renderScriptBlocks(site);

  cosmeticPause.textContent = message(site.cosmeticPaused ? "cosmeticResume" : "cosmeticPause");
  status(byId("cosmeticStatus"), site.cosmeticPaused ? message("cosmeticPausedStatus") : "");
  sitePause.textContent = site.pause && site.pause !== site.host ? message("resumeDomain", site.pause)
    : site.pause ? message("resumeSite") : message("sitePause");
  const blocked = byId("trackersBlocked");
  showCount(blocked, site.blocked ?? message("noData"), animateCounts);
  blocked.parentElement.toggleAttribute("data-unavailable", site.blocked === null);
  byId("blockCountStale").hidden = !site.blockCountStale;
  blocked.title = site.blocked === null ? message("noDataHelp")
    : site.blockCountStale ? message("staleDataHelp") : "";
  showCount(byId("trackersDetected"), site.detections.length, animateCounts);
  showCount(byId("elementsHidden"), site.hidden, animateCounts);
  showCount(byId("cookiesCount"), site.cookies?.length ?? "—", animateCounts);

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
  byId("restorePicker").hidden = !site.temporaryHidden;
  byId("restorePicker").textContent = message("pickerRestore", String(site.temporaryHidden));
  byId("savedElementSection").hidden = !site.savedElements.length;
  byId("savedElementList").replaceChildren(...site.savedElements.map(id => {
    const row = createRow(id, "");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button quiet";
    remove.textContent = message("pickerForget");
    remove.setAttribute("aria-label", message("pickerForgetRule", id));
    remove.addEventListener("click", () => void operate(async () => {
      await request("popup:forgetElement", { expected: currentDocument(), id });
      await load();
      byId("tabActivity").focus();
    }));
    row.append(remove);
    return row;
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

function renderScriptBlocks(site) {
  byId("scriptOrigin").textContent = site.origin;
  byId("scriptBlockList").replaceChildren(...site.scriptBlocks.map(path => {
    const row = createRow(path, "");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button quiet";
    remove.textContent = message("scriptBlockUndo");
    remove.setAttribute("aria-label", message("scriptBlockUndoPath", path));
    remove.addEventListener("click", () => void operate(async () => {
      await updateScriptBlock(path, false);
      if (snapshot.site) scriptBlockPath.focus();
    }));
    row.append(remove);
    return row;
  }));
}

async function updateScriptBlock(path, blocked) {
  await request("popup:scriptBlock", { expected: currentDocument(), path, blocked });
  await load(true);
  status(byId("notice"), message("reloadToApply"));
}

byId("scriptBlockForm").addEventListener("submit", event => {
  event.preventDefault();
  void operate(async () => {
    const paths = scriptBlockPath.value.split("\n").map(path => path.trim()).filter(Boolean);
    const selector = byId("scriptBlockSelector").value.trim();
    const expected = currentDocument();
    await request("popup:saveSiteRules", { expected, paths, selector });
    await load(true);
    if (snapshot.site?.documentId !== expected.documentId || snapshot.site.tabId !== expected.tabId) {
      throw new Error(message("errorPageChangedRetry"));
    }
    if (!paths.every(path => snapshot.site.scriptBlocks.includes(path)) ||
        (selector && !snapshot.site.savedElements.includes(selector))) {
      throw new Error(message("customRulesUnconfirmed"));
    }
    byId("scriptBlockForm").reset();
    if (event.submitter?.id === "saveRulesAndReload") await reloadCurrentPage();
    else status(byId("notice"), message("customRulesSaved", snapshot.site.host), "good");
  });
});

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

async function load(cached = false, animateCounts = false) {
  render(await request("popup:get", { cached }), animateCounts);
}

function resetPageActivity() {
  for (const id of ["trackersBlocked", "trackersDetected", "elementsHidden"]) showCount(byId(id), 0);
  byId("trackersBlocked").parentElement.removeAttribute("data-unavailable");
  byId("trackersBlocked").title = "";
  byId("blockCountStale").hidden = true;
  byId("blockSources").hidden = true;
  showCount(byId("cookiesCount"), "—");
  byId("cookiesList").replaceChildren();
  byId("cookieEmpty").hidden = true;
  byId("trackerList").replaceChildren();
  byId("trackerEmpty").hidden = true;
}

async function reloadCurrentPage(mode = "page") {
  const expected = currentDocument();
  if (!liveWindow) return request("popup:openReloadWindow", { expected, mode });
  await showReloadProgress(expected, mode);
}

async function showReloadProgress(expected, mode) {
  const before = snapshot;
  const resetAt = performance.now();
  resetPageActivity();
  byId("siteDetails").hidden = false;
  reloadStatus.hidden = false;
  reloadStatus.textContent = message("reloadCollecting");
  try {
    if (mode !== "observe") {
      const { reloaded } = await request("popup:reload", { expected, mode });
      if (!reloaded) {
        await load();
        status(byId("notice"), message("reloadToApply"));
        return;
      }
    }
    const deadline = performance.now() + 30_000;
    let completeAt;
    let sampled = false;
    let nextSample = 0;
    let current;
    while (performance.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 350));
      const now = performance.now();
      if (now - resetAt < 600) continue;
      const sample = now >= nextSample;
      const progress = await request("popup:reloadProgress", {
        expected, sample, knownDocumentId: current?.documentId,
        filtering: current?.filtering, cosmeticEnabled: current?.filtering && !current.cosmeticPaused
      });
      if (progress.pending) continue;
      if (sample) {
        // Leave room in Chromium's matched-rules quota for subsequent reloads.
        nextSample = now + (sampled ? 4000 : 1100);
        sampled = true;
      }
      if (progress.activity) {
        const changed = Object.entries(progress.activity).some(([key, value]) =>
          JSON.stringify(value) !== JSON.stringify(current[key]));
        if (changed) {
          current = { ...current, ...progress.activity };
          render({ ...snapshot, site: current }, true);
        }
      } else {
        current = progress.site;
        render(progress, true);
        updateButtons();
        completeAt = undefined;
        if (!current) return;
      }
      if (!progress.loading && completeAt === undefined) {
        completeAt = now;
      }
      if (completeAt !== undefined && now - completeAt >= 8500 && sample) break;
    }
    if (snapshot === before || snapshot.site?.documentId === expected.documentId) throw new Error(message("reloadTimedOut"));
    await load(true, true);
  } catch (error) {
    if (snapshot === before) {
      if (before) render(before);
      else await load(true).catch(() => { byId("siteDetails").hidden = true; });
    }
    throw error;
  } finally {
    reloadStatus.hidden = true;
  }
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

const elementSelectorForm = byId("elementSelectorForm");
elementSelectorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void operate(async () => {
    await request("popup:saveElementSelector", {
      expected: currentDocument(), selector: byId("elementSelector").value
    });
    elementSelectorForm.reset();
    await load();
  });
});

for (const id of ["startPicker", "rememberPicker"]) {
  byId(id).addEventListener("click", () => void operate(async () => {
    const remember = id === "rememberPicker";
    const labels = { help: message(remember ? "pickerRememberHelp" : "pickerHelp"), cancel: message("cancel") };
    if (remember) Object.assign(labels, {
      preview: message("pickerSavePreview", "$1"), confirm: message("pickerSaveConfirm"),
      unavailable: message("pickerSaveUnavailable"), limit: message("pickerSaveLimit")
    });
    await request("popup:pickerStart", { expected: currentDocument(), labels, remember });
    window.close();
  }));
}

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

function renderReport(response, dates, rules) {
  const { site, protection } = response;
  const protectionStatus = protection.partial ? "protectionPartial" : !protection.enabled ? "pausedGlobal"
    : site.pause ? "pausedSite" : site.visitPaused ? "pausedTab" : "active";
  const rows = [
    // Cada carpeta desempaquetada recibe otro ID y otro almacenamiento: el ID distingue la instalación.
    "CapiGuard " + chrome.runtime.getManifest().version + " · " + chrome.runtime.id,
    message("currentLevel", message("level_" + site.level)),
    message("protection") + " · " + message(protectionStatus),
    message("reportBlocked", String(site.blocked ?? message("noData"))) +
      (site.blockCountStale ? " · " + message("lastCount") : ""),
    ...Object.entries(listNames)
      .filter(([id]) => site.blockSources && Object.hasOwn(site.blockSources, id))
      .map(([id, name]) => "  " + name + " · " + site.blockSources[id]),
    message("reportManualHidden", String(site.manualHidden)),
    message("reportSignals", [...site.reputation.indicators.map(key => labels[key]),
      ...site.detections.map(item => item.name)].filter(Boolean).join(" · ") || message("reportNoSignals")),
    ...dates.map(([name, date]) => name + " · " + date)
  ];
  if (rules) {
    rows.push(
      message("reportCustomScripts", [String(rules.installedScripts), String(rules.savedScripts),
        String(site.blockSources?.custom_scripts ?? message("noData"))]),
      message("reportCustomSelectors", [String(rules.savedSelectors),
        String(rules.receivedSelectors ?? message("noData")), String(rules.appliedSelectors ?? message("noData"))]),
      message(rules.cosmeticEnabled === null ? "reportCosmeticUnreachable"
        : rules.cosmeticEnabled ? "reportCosmeticOn" : "reportCosmeticOff")
    );
  }
  if (reportDomain.checked) rows.push(message("reportDomain", site.host));
  byId("reportPreview").value = rows.join("\n");
}

const reportType = byId("siteReportType");
const siteReportTypes = {
  broken: "siteReportBroken", ads: "siteReportAds", tracking: "siteReportTracking", other: "siteReportOther"
};
let reportData;
let isSiteReport = false;

function refreshReport() {
  const [source, dates, rules] = reportData;
  if (!isSiteReport) {
    renderReport(source, dates, rules);
    return;
  }

  const { site, protection } = source;
  const protectionStatus = protection.partial ? "protectionPartial" : !protection.enabled ? "pausedGlobal"
    : site.pause ? "pausedSite" : site.visitPaused ? "pausedTab" : "active";
  const rows = [
    "CapiGuard " + chrome.runtime.getManifest().version,
    message("siteReportCategory") + " · " + message(siteReportTypes[reportType.value]),
    message("currentLevel", message("level_" + site.level)),
    message("protection") + " · " + message(protectionStatus),
    message("reportBlocked", String(site.blocked ?? message("noData"))),
    ...Object.entries(listNames)
      .filter(([id]) => site.blockSources && Object.hasOwn(site.blockSources, id))
      .map(([id, name]) => "  " + name + " · " + site.blockSources[id]),
    ...dates.map(([name, date]) => name + " · " + date)
  ];
  if (rules) {
    rows.push(message(rules.cosmeticEnabled === null ? "reportCosmeticUnreachable"
      : rules.cosmeticEnabled ? "reportCosmeticOn" : "reportCosmeticOff"));
  }
  if (reportDomain.checked) rows.push(message("reportDomain", site.host));
  byId("reportPreview").value = rows.join("\n");
}

reportDomain.addEventListener("change", refreshReport);
reportType.addEventListener("change", refreshReport);

async function openReport(siteReport) {
  const source = snapshot;
  const datesTask = Promise.all(listMetadata.map(async ([name, path, field]) => {
    try {
      const result = await fetch(chrome.runtime.getURL(path));
      if (!result.ok) throw new Error("metadata");
      const metadata = await result.json();
      return [name, new Date(metadata[field]).toISOString().slice(0, 10)];
    } catch {
      return [name, message("dateUnavailable")];
    }
  }));
  const [dates, rules] = await Promise.all([
    datesTask,
    request("popup:ruleStatus", { expected: currentDocument() }).catch(() => null)
  ]);
  reportData = [source, dates, rules];
  isSiteReport = siteReport;
  byId("reportTitle").textContent = message(siteReport ? "siteReport" : "reportDiagnostics");
  byId("siteReportCategory").hidden = !siteReport;
  byId("siteReportHelp").hidden = !siteReport;
  byId("diagnosticHelp").hidden = siteReport;
  byId("openReportIssues").hidden = !siteReport;
  reportType.value = "broken";
  reportDomain.checked = false;
  status(byId("reportStatus"), "");
  refreshReport();
  reportDialog.showModal();
}

byId("openReport").addEventListener("click", () => void operate(() => openReport(false)));
byId("openSiteReport").addEventListener("click", () => void operate(() => openReport(true)));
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
reloadPage.addEventListener("click", () => void operate(() => reloadCurrentPage()));
cosmeticPause.addEventListener("click", () => void operate(async () => {
  await request("popup:cosmeticPause", { paused: !snapshot.site.cosmeticPaused, expected: currentDocument() });
  await load(true);
}));
sitePause.addEventListener("click", () => void operate(async () => {
  await request("popup:sitePause", { paused: !snapshot.site.pause, expected: currentDocument() });
  await load();
  status(byId("notice"), message("reloadToApply"));
}));
siteResumeReload.addEventListener("click", () => void operate(() => reloadCurrentPage("site")));
for (const button of [visitPause, visitResume]) {
  button.addEventListener("click", () => void operate(() => reloadCurrentPage("visit")));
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
void operate(async () => {
  const mode = liveWindow ? launch.get("reload") : null;
  if (!mode) return load();
  // Consume the initial command once. Refreshing this extension window must not reload the site again.
  launch.delete("reload");
  const url = new URL(location.href);
  url.search = launch.toString();
  history.replaceState(null, "", url);
  if (mode === "observe") {
    await showReloadProgress({ tabId: Number(launch.get("tab")), documentId: launch.get("document") }, mode);
    return;
  }
  await load(true);
  if (snapshot.site?.documentId !== launch.get("document")) throw new Error(message("errorPageChanged"));
  await reloadCurrentPage(mode);
});
