import { videoPostcardApi } from "./video-postcards-api.js";
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
if (url.pathname.startsWith("/api/video-postcards/")) {
  return videoPostcardApi(request, env);
}
    if (url.pathname === "/api/health") {
      if (!env.DB) {
        return Response.json(
          { ok: false, database: "not_bound" },
          { status: 503 }
        );
      }

      try {
        await env.DB.prepare("SELECT 1 AS ready").first();

        return Response.json({
          ok: true,
          database: "connected"
        });
      } catch {
        return Response.json(
          { ok: false, database: "unavailable" },
          { status: 503 }
        );
      }
    }
if (url.pathname === "/api/status") {
  return Response.json({
    ok: true,
    application: "The Game Changer | Jubilee 3025",
    backend: "worker-active",
    databaseConfigured: Boolean(env.DB),
    version: "backend-integration"
  });
}
    return env.ASSETS.fetch(request);
  }
};
