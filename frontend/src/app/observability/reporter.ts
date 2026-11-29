import type {
  FrontendEvent,
  FrontendEventType,
} from "./events";

const STORAGE_KEY = "incidentops_frontend_events";
const SESSION_KEY = "incidentops_frontend_session";
const MAX_EVENTS = 100;

function getSessionId(): string {
  try {
    let sessionId = sessionStorage.getItem(SESSION_KEY);

    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }

    return sessionId;
  } catch {
    return "session-unavailable";
  }
}

function getSafeRoute(pathname: string): string {
  const segments = pathname.split("/");

  if (segments[1] === "orders" && segments[2]) {
    return "/orders/[id]";
  }

  if (segments[1] === "products" && segments[2]) {
    return "/products/[id]";
  }

  return pathname;
}

export function reportFrontendEvent(
  eventType: FrontendEventType,
  details: FrontendEvent["details"] = {},
): void {
  if (typeof window === "undefined") return;

  const event: FrontendEvent = {
    event_id: crypto.randomUUID(),
    event_type: eventType,
    timestamp: new Date().toISOString(),
    session_id: getSessionId(),
    route: getSafeRoute(window.location.pathname),
    details,
  };

  // Local development transport.
  console.info("[IncidentOps Frontend Event]", event);

  try {
    const existing = sessionStorage.getItem(STORAGE_KEY);
    const events: FrontendEvent[] = existing
      ? JSON.parse(existing)
      : [];

    events.push(event);

    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(events.slice(-MAX_EVENTS)),
    );
  } catch {
    // Monitoring must never break the application.
  }
}