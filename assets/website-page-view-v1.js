(() => {
  const endpoint = "https://word-count-business-prod-production.up.railway.app/api/public/analytics/page-view";
  const visitorKey = "routineoff.analytics.visitor";
  const sessionKey = "routineoff.analytics.session";
  const lastEventKey = "routineoff.analytics.last-event";
  const sessionTimeout = 30 * 60 * 1000;

  function newId() {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  function readRecord(storage, key) {
    try {
      return JSON.parse(storage.getItem(key) || "null");
    } catch {
      return null;
    }
  }

  function dimension(value) {
    const label = (value || "").trim().toLowerCase();
    return /^[a-z0-9][a-z0-9_-]{0,59}$/.test(label) ? label : "";
  }

  function touchSession(now, attribution) {
    let session = readRecord(localStorage, sessionKey);
    if (!session?.id || now - Number(session.lastSeen || 0) >= sessionTimeout) {
      session = { id: newId(), lastSeen: now, attribution };
    } else {
      session.lastSeen = now;
      if (attribution) session.attribution = attribution;
    }
    localStorage.setItem(sessionKey, JSON.stringify(session));
    return session;
  }

  try {
    const query = new URLSearchParams(window.location.search);
    const source = dimension(query.get("utm_source"));
    const campaign = dimension(query.get("utm_campaign"));
    const attribution = source || campaign ? {
      source: source || "campaign",
      medium: dimension(query.get("utm_medium")),
      campaign,
    } : undefined;
    const now = Date.now();

    if (document.currentScript.hasAttribute("data-attribution-only")) {
      // The hydrated guide already sends the page view. Seed its session for campaign-only links.
      if (campaign && !source) touchSession(now, attribution);
      return;
    }

    const path = window.location.pathname;
    const last = readRecord(sessionStorage, lastEventKey);
    if (last?.path === path && now - Number(last.at || 0) < 750) return;

    let visitorId = localStorage.getItem(visitorKey) || "";
    if (visitorId.length < 16) {
      visitorId = newId();
      localStorage.setItem(visitorKey, visitorId);
    }
    const session = touchSession(now, attribution);
    let referrerHost = "";
    if (document.referrer) {
      try {
        referrerHost = new URL(document.referrer).hostname;
      } catch {
        // A malformed referrer does not prevent the page view.
      }
    }
    sessionStorage.setItem(lastEventKey, JSON.stringify({ path, at: now }));
    window.fetch(endpoint, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        visitor_id: visitorId,
        session_id: session.id,
        event_id: newId(),
        path,
        referrer_host: referrerHost,
        campaign_source: session.attribution?.source || "",
        campaign_medium: session.attribution?.medium || "",
        campaign_name: session.attribution?.campaign || "",
      }),
    }).catch(() => {});
  } catch {
    // A browser that blocks storage can still use the page.
  }
})();
