import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

import { scheduledIngestion } from "../lib/scheduled-ingestion";
import { refreshScheduledMacro } from "../lib/macro-core/brange-scheduled";

export default {
  async scheduled(controller: ScheduledController, env: Cloudflare.Env) {
    if (!env.DB) throw new Error("DATABASE_UNAVAILABLE");
    const result = await refreshScheduledMacro(controller.scheduledTime, "https://brangecycle.jimblogic.chatgpt.site");
    if (result.status !== "OUTSIDE_WINDOW") {
      console.info("BRANGE_MACRO_SCHEDULED", result);
      if (result.status !== "VERIFIED") throw new Error("MACRO_SCHEDULE_NOT_VERIFIED");
      return;
    }
    return scheduledIngestion(controller.scheduledTime, env.DB);
  },
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const headers = new Headers(request.headers);
    headers.set("x-brangecycle-locale", new URL(request.url).pathname.split("/")[1] === "es" ? "es" : "en");
    const incoming = new Request(request, {headers});
    return runWithConnectorBinding(binding, async () => {
      const handlerStarted = performance.now();
      const response = await handler.fetch(incoming, env, ctx);
      const secured = new Response(response.body, response);
      const previousTiming = secured.headers.get("Server-Timing");
      secured.headers.set("Server-Timing", `${previousTiming ? previousTiming + ", " : ""}app;dur=${(performance.now()-handlerStarted).toFixed(2)}`);
      secured.headers.set("X-Content-Type-Options", "nosniff");
      secured.headers.set("X-Robots-Tag", "noindex, nofollow");
      secured.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      secured.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
      secured.headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'self' https://chatgpt.com; base-uri 'self'; object-src 'none'; form-action 'self'");
      return secured;
    });
  },
};
