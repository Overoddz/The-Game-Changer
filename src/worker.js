export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({
        project: "The Game Changer | Jubilee 3025",
        status: "ok",
        databaseConfigured: Boolean(env.DB)
      });
    }
if (url.pathname === "/api/db-test") {
  if (!env.DB) {
    return Response.json(
      { databaseConnected: false },
      { status: 503 }
    );
  }

  try {
    const result = await env.DB
      .prepare("SELECT 1 AS test_value")
      .first();

    return Response.json({
      databaseConnected: result?.test_value === 1,
      testValue: result?.test_value ?? null
    });
  } catch (error) {
    return Response.json(
      { databaseConnected: false, queryFailed: true },
      { status: 500 }
    );
  }
}
    return env.ASSETS.fetch(request);
  }
};
