import type { Instrumentation } from "next";

/** Server-side errors (routes, pages, server actions) go to PostHog error tracking. */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { captureServerException } = await import("@/lib/analytics/server");
  await captureServerException(error, request.headers, {
    error_surface: "server",
    request_method: request.method,
    request_path: request.path.split("?")[0],
    route_path: context.routePath,
    route_type: context.routeType,
    runtime: process.env.NEXT_RUNTIME,
  });
};
