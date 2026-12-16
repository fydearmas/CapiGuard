export const seasonalIconAlarm = "capiguard-seasonal-icon";
export const seasonalIconSetting = "seasonalIconStyle";
const christmasRibbonSeen = "seasonal:christmasRibbonSeen";
const iconSizes = [16, 32, 48, 128];

export function normalizeIconStyle(style) {
  return style === "gorro-hacker" || style === "normal" ? style : "casco-guerrero";
}

// Gregorian computus. UTC keeps calendar arithmetic independent of changes to the local clock.
function carnivalTuesday(year) {
  const century = Math.floor(year / 100);
  const cycle = year % 19;
  const correction = Math.floor((century - Math.floor((century + 8) / 25) + 1) / 3);
  const moon = (19 * cycle + century - Math.floor(century / 4) - correction + 15) % 30;
  const remainder = year % 100;
  const weekday = (32 + 2 * (century % 4) + 2 * Math.floor(remainder / 4) - moon - remainder % 4) % 7;
  const adjustment = Math.floor((cycle + 11 * moon + 22 * weekday) / 451);
  const easter = moon + weekday - 7 * adjustment + 114;
  return Date.UTC(year, Math.floor(easter / 31) - 1, easter % 31 + 1 - 47);
}

export function seasonFor(date) {
  const month = date.getMonth();
  const day = date.getDate();
  if (month === 9 && day >= 24) return "halloween";
  if (month === 11) return day < 31 ? "navidad" : "ano-nuevo";
  if (month === 0 && day <= 6) return "ano-nuevo";

  const year = date.getFullYear();
  const tuesday = carnivalTuesday(year);
  const saturday = new Date(tuesday);
  saturday.setUTCDate(saturday.getUTCDate() - 3);
  const today = Date.UTC(year, month, day);
  return today >= saturday.getTime() && today <= tuesday ? "carnaval" : null;
}

export function iconPaths(date, style) {
  const theme = normalizeIconStyle(style);
  const season = theme === "normal" ? null : seasonFor(date);
  const directory = season ? `icons/seasonal/${theme}/${season}` : "icons";
  return Object.fromEntries(iconSizes.map(size => [size, `${directory}/icon${size}.png`]));
}

export function nextIconRefresh(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
}

let pending = Promise.resolve();

export function refreshSeasonalIcon() {
  const update = pending.catch(() => {}).then(async () => {
    const { [seasonalIconSetting]: style } = await chrome.storage.local.get(seasonalIconSetting);
    const now = new Date();
    await chrome.alarms.create(seasonalIconAlarm, { when: nextIconRefresh(now) });
    const path = Object.fromEntries(Object.entries(iconPaths(now, style))
      .map(([size, file]) => [size, chrome.runtime.getURL(file)]));
    await chrome.action.setIcon({ path });
  });
  pending = update;
  return update;
}

let ribbonQueue = Promise.resolve();

export function christmasRibbon(consumeEntrance) {
  const state = ribbonQueue.catch(() => {}).then(async () => {
    const { [seasonalIconSetting]: style } = await chrome.storage.local.get(seasonalIconSetting);
    if (normalizeIconStyle(style) === "normal" || seasonFor(new Date()) !== "navidad") {
      return { visible: false, animate: false };
    }
    if (!consumeEntrance) return { visible: true, animate: false };

    const { [christmasRibbonSeen]: seen } = await chrome.storage.session.get(christmasRibbonSeen);
    if (!seen) await chrome.storage.session.set({ [christmasRibbonSeen]: true });
    return { visible: true, animate: !seen };
  });
  ribbonQueue = state;
  return state;
}
