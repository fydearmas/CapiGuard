const LOCALES = { es: "es", en: "en", "pt-BR": "pt_BR" };
let catalog = null;

export class LocalizedError extends Error {}

export async function loadLanguage() {
  try {
    const { interfaceLanguage } = await chrome.storage.local.get("interfaceLanguage");
    if (typeof interfaceLanguage !== "string" || !Object.hasOwn(LOCALES, interfaceLanguage)) return "auto";
    const response = await fetch(chrome.runtime.getURL(`_locales/${LOCALES[interfaceLanguage]}/messages.json`));
    if (!response.ok) return "auto";
    catalog = await response.json();
    return interfaceLanguage;
  } catch {
    return "auto";
  }
}

export function message(key, values = []) {
  const entry = catalog && Object.hasOwn(catalog, key) ? catalog[key] : null;
  if (!entry) return chrome.i18n.getMessage(key, values);

  const substitutions = Array.isArray(values) ? values : [values];
  return entry.message.replace(/\$([A-Z0-9_]+)\$/gi, (original, name) => {
    const placeholder = entry.placeholders?.[name.toLowerCase()];
    return placeholder ? placeholder.content.replace(/\$(\d+)/g, (_, index) => substitutions[Number(index) - 1] ?? "") : original;
  });
}

export function localizePage() {
  document.documentElement.lang = message("languageTag");
  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = message(element.dataset.i18n);
  }
  for (const attribute of ["aria-label", "placeholder"]) {
    for (const element of document.querySelectorAll(`[data-i18n-${attribute}]`)) {
      element.setAttribute(attribute, message(element.getAttribute(`data-i18n-${attribute}`)));
    }
  }
}
