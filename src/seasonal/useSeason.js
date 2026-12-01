import { useCallback, useMemo, useState } from "react";

import { SEASON, SEASONAL_ENABLED } from "./seasonalConfig.js";

/*
 * Which seasonal phase (if any) is showing on a page right now, its
 * graphics with every layer merged, and whether this person has closed the
 * banner. All the rules live in seasonalConfig.js.
 */

const STORAGE_PREFIX = "biashnet:seasonal-dismissed";

// Dates in the config are calendar days in Kenya (UTC+3, no daylight saving).
function kenyaDay(date = new Date()) {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/*
 * Layered, later wins: season → phase → page → this page in this phase.
 */
export function activePhase(page, today = kenyaDay()) {
  const pageConfig = SEASON?.pages?.[page];

  if (!SEASONAL_ENABLED || !pageConfig || pageConfig.enabled === false) return null;
  if (today < SEASON.starts || today > SEASON.ends) return null;

  const phase = SEASON.phases.find((item) => today <= item.until);
  const message = phase?.messages?.[page];
  if (!phase || !message) return null;

  const look = {
    ...(SEASON.look || {}),
    ...(phase.look || {}),
    ...(pageConfig.look || {}),
    ...(message.look || {}),
  };

  return { key: phase.key, title: message.title || phase.title, message, look };
}

function storageKey(page, phaseKey) {
  return `${STORAGE_PREFIX}:${SEASON.id}:${phaseKey}:${page}`;
}

function readDismissed(key) {
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function useSeason(page) {
  const phase = useMemo(() => activePhase(page), [page]);
  const key = phase ? storageKey(page, phase.key) : null;

  const [dismissed, setDismissed] = useState(() => (key ? readDismissed(key) : false));

  const dismiss = useCallback(() => {
    setDismissed(true);
    if (!key) return;
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // Private browsing etc. — it just stays closed for this visit.
    }
  }, [key]);

  return {
    phase,
    look: phase?.look || null,
    // Decorations show for the whole season; only the banner can be closed.
    active: Boolean(phase),
    showBanner: Boolean(phase) && !dismissed,
    dismiss,
  };
}
