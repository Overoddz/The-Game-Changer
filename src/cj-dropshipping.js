
const CJ_BASE = "https://developers.cjdropshipping.com/api2.0/v1";

export async function getCJAccessToken(apiKey) {
  if (!apiKey) {
    throw new Error("CJ API key is not configured");
  }

  const response = await fetch(
    `${CJ_BASE}/authentication/getAccessToken`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ apiKey })
    }
  );

  if (!response.ok) {
    throw new Error(`CJ authentication failed: HTTP ${response.status}`);
  }

  const result = await response.json();

  if (
    result.result === false ||
    (result.code != null && result.code !== 200 && result.code !== 0) ||
    !result.data?.accessToken
  ) {
    throw new Error("CJ authentication was unsuccessful");
  }

  return result.data;
}

export async function getCJProducts(accessToken, options = {}) {
  if (!accessToken) {
    throw new Error("CJ access token is not configured");
  }

  const params = new URLSearchParams({
    page: String(options.page || 1),
    size: String(Math.min(options.size || 10, 100))
  });

  if (options.keyword) {
    params.set("keyWord", options.keyword);
  }

  const response = await fetch(
    `${CJ_BASE}/product/listV2?${params.toString()}`,
    {
      headers: {
        "CJ-Access-Token": accessToken
      }
    }
  );

  if (!response.ok) {
    throw new Error(`CJ request failed: HTTP ${response.status}`);
  }

  const result = await response.json();

  if (
    result.result === false ||
    (result.code != null && result.code !== 200 && result.code !== 0)
  ) {
    throw new Error(`CJ API error: ${result.code}`);
  }

  return result.data;
}
