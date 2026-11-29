
"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { reportFrontendEvent } from "./reporter";

export function FrontendMonitor() {
  const pathname = usePathname();

  useEffect(() => {
    function handleError(event: ErrorEvent) {
      reportFrontendEvent("frontend_error", {
        error_type: "javascript_error",
        message: (event.message || "Unknown error").slice(0, 300),
        filename: event.filename?.slice(-200) ?? "",
        line: event.lineno ?? 0,
      });
    }

    function handleUnhandledRejection(event: PromiseRejectionEvent) {
      const reason = event.reason;

      const message =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "Unhandled promise rejection";

      reportFrontendEvent("unhandled_rejection", {
        error_type: "unhandled_promise_rejection",
        message: message.slice(0, 300),
      });
    }

    function getRequestPath(input: RequestInfo | URL): string {
      try {
        const rawUrl =
          input instanceof Request
            ? input.url
            : input instanceof URL
              ? input.href
              : input;

        return new URL(rawUrl, window.location.origin).pathname;
      } catch {
        return "";
      }
    }

    function getRequestMethod(
      input: RequestInfo | URL,
      init?: RequestInit,
    ): string {
      if (init?.method) {
        return init.method.toUpperCase();
      }

      if (input instanceof Request) {
        return input.method.toUpperCase();
      }

      return "GET";
    }

    const originalFetch = window.fetch;

    window.fetch = async function (input, init) {
      const requestPath = getRequestPath(input);
      const method = getRequestMethod(input, init);
      const isLabApi = requestPath.startsWith("/api/lab/");

      try {
        const response = await originalFetch.call(
          window,
          input,
          init,
        );

        if (isLabApi && response.status >= 400) {
          reportFrontendEvent("api_request_failed", {
            method,
            endpoint: requestPath,
            status_code: response.status,
          });
        }

        return response;
      } catch (error) {
        if (isLabApi) {
          reportFrontendEvent("api_request_failed", {
            method,
            endpoint: requestPath,
            error_type: "network_error",
            message:
              error instanceof Error
                ? error.message.slice(0, 300)
                : "Network request failed",
          });
        }

        throw error;
      }
    };

    function handleOrderLinkClick(event: MouseEvent) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const link = target.closest("a");

      if (!(link instanceof HTMLAnchorElement)) return;

      if (/^\/orders\/[^/]+\/?$/.test(link.pathname)) {
        reportFrontendEvent("user_action", {
          action: "order_link_clicked",
          target_route: "/orders/[id]",
        });
      }
    }

    window.addEventListener("error", handleError);
    window.addEventListener(
      "unhandledrejection",
      handleUnhandledRejection,
    );

    document.addEventListener(
      "click",
      handleOrderLinkClick,
      true,
    );

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener(
        "unhandledrejection",
        handleUnhandledRejection,
      );

      document.removeEventListener(
        "click",
        handleOrderLinkClick,
        true,
      );

      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    reportFrontendEvent("route_view", {
      route: pathname,
    });
  }, [pathname]);

  return null;
}
