{`export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Backend readiness check
    if (url.pathname === "/api/health") {
      return Response.json({
        project: "The Game Changer | Jubilee 3025",
        status: "ok",
        databaseConfigured: Boolean(env.DB)
      });
    }

    // Preserve existing website and Postcard Studio
    return env.ASSETS.fetch(request);
  }
};`}
