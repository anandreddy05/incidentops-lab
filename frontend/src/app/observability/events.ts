
export type FrontendEventType =
  | "frontend_error"
  | "unhandled_rejection"
  | "api_request_failed"
  | "user_action"
  | "route_view"
  | "route_not_found"
  | "navigation_failed";

export type FrontendEvent = {
  event_id: string;
  event_type: FrontendEventType;
  timestamp: string;
  session_id: string;
  route: string;
  details: Record<string, string | number | boolean | null>;
};
