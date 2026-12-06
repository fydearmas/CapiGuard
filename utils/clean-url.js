const trackingNames = [
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
  "utm_source_platform", "utm_creative_format", "utm_marketing_tactic",
  "fbclid", "gclid", "dclid", "gbraid", "wbraid", "msclkid", "ttclid", "twclid"
];
const tracking = new Set(trackingNames);
const sensitiveKey = /^(?:access_token|auth_key|hash|signed|__token__|auth(?:orization)?|code|credential|expires?|hmac|jwt|key|key-pair-id|nonce|oauth.*|password|policy|sig(?:nature)?|state|token|x-amz-.+|x-goog-.+)$/i;
const automaticQueries = [
  "utm_source|utm_medium|utm_campaign|utm_term|utm_content|utm_id|fbclid|gclid|msclkid",
  "utm_source|fbclid|gclid|ttclid|variant|lang|page"
];
const authenticationPaths = "auth|authorize|callback|login|logout|oauth2?|openid|saml|signin|sign-in|sso";
const protectedPaths = "checkout|download|pay|payment|reset|verify|webhook";
const sensitivePath = new RegExp("^(?:/[^?#]*)?/(?:" + authenticationPaths + "|" + protectedPaths + ")(?:[/._-]|$)", "i");

export const navigationCleaningRules = [
  ...[authenticationPaths, protectedPaths].map(paths => ({
    priority: 6,
    action: { type: "allow" },
    condition: {
      regexFilter: "^https?://[^/?#]+/(?:[^?#]*/)?(?:" + paths + ")(?:[/?#._-]|$)",
      resourceTypes: ["main_frame"]
    }
  })),
  ...automaticQueries.map(keys => ({
    priority: 4,
    action: { type: "redirect", redirect: { transform: { queryTransform: { removeParams: trackingNames } } } },
    condition: {
      regexFilter: "^https?://[^/?#]+/[^?#%]*[?](?:(?:" + keys + ")=[^&#]*(?:&|$))+$",
      isUrlFilterCaseSensitive: true,
      requestMethods: ["get"],
      resourceTypes: ["main_frame"]
    }
  }))
];

export function cleanLink(url) {
  if (url.username || url.password || sensitivePath.test(decodePath(url.pathname))) return null;
  const entries = url.search.slice(1).split("&");
  const keys = entries.map(entry => new URLSearchParams(entry).keys().next().value ?? "");
  if (keys.some(key => sensitiveKey.test(key))) return null;
  const keep = entries.filter((_, index) => !tracking.has(keys[index]));
  if (keep.length === entries.length) return null;
  const prefix = url.href.slice(0, url.href.indexOf("?"));
  return prefix + (keep.length ? "?" + keep.join("&") : "") + url.hash;
}

function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
