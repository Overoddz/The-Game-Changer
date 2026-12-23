import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  hashSessionToken
} from "./auth.js";

test("password hashing and verification", async () => {
  const password = "Jubilee-Test-Password-2026!";
  const hash = await hashPassword(password);

  assert.ok(hash.startsWith("pbkdf2-sha256:"));
  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(
    await verifyPassword("incorrect-password", hash),
    false
  );
});

test("password hashes use unique salts", async () => {
  const password = "Jubilee-Test-Password-2026!";
  const first = await hashPassword(password);
  const second = await hashPassword(password);

  assert.notEqual(first, second);
});

test("session tokens are unique and hashable", async () => {
  const first = createSessionToken();
  const second = createSessionToken();

  assert.equal(first.length, 64);
  assert.notEqual(first, second);

  const hash = await hashSessionToken(first);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, first);
  assert.equal(hash, await hashSessionToken(first));
});
test("registration remains disabled by default", async () => {
  const { default: worker } = await import("./worker.js");

  const request = new Request(
    "https://example.com/api/auth/register",
    {
      method: "POST",
      headers: {
        "Origin": "https://example.com",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "test@example.com",
        password: "TestPassword123!"
      })
    }
  );

  const response = await worker.fetch(request, {
    REGISTRATION_ENABLED: "false"
  });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "Registration not enabled"
  });
});
test("login remains disabled by default", async () => {
  const { default: worker } = await import("./worker.js");

  const request = new Request(
    "https://example.com/api/auth/login",
    {
      method: "POST",
      headers: {
        "Origin": "https://example.com",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: "test@example.com",
        password: "TestPassword123!"
      })
    }
  );

  const response = await worker.fetch(request, {
    LOGIN_ENABLED: "false"
  });

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "Login not enabled"
  });
});
test("session endpoint rejects missing cookie", async () => {
  const { default: worker } = await import("./worker.js");

  const request = new Request(
    "https://example.com/api/auth/me",
    { method: "GET" }
  );

  const response = await worker.fetch(request, {
    DB: {}
  });

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    authenticated: false
  });
});
test("expired or revoked sessions are rejected", async () => {
  const { default: worker } = await import("./worker.js");

  const token = createSessionToken();

  for (const scenario of ["expired", "revoked"]) {
    let queried = false;

    const mockDB = {
      prepare() {
        queried = true;
        return {
          bind() {
            return {
              async first() {
                // Simulates no valid session returned by D1.
                return null;
              }
            };
          }
        };
      }
    };

    const request = new Request(
      "https://example.com/api/auth/me",
      {
        headers: {
          Cookie: `jubilee_session=${token}`
        }
      }
    );

    const response = await worker.fetch(request, {
      DB: mockDB
    });

    assert.equal(response.status, 401, scenario);
    assert.deepEqual(await response.json(), {
      authenticated: false
    });
    assert.equal(queried, true);
  }
});
test("logout revokes session and clears cookie", async () => {
  const { default: worker } = await import("./worker.js");

  const token = createSessionToken();
  const expectedHash = await hashSessionToken(token);

  let revokedHash = null;

  const mockDB = {
    prepare() {
      return {
        bind(hash) {
          revokedHash = hash;
          return {
            async run() {
              return { success: true };
            }
          };
        }
      };
    }
  };

  const request = new Request(
    "https://example.com/api/auth/logout",
    {
      method: "POST",
      headers: {
        Origin: "https://example.com",
        Cookie: `jubilee_session=${token}`
      }
    }
  );

  const response = await worker.fetch(request, {
    DB: mockDB
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    loggedOut: true
  });
  assert.equal(revokedHash, expectedHash);

  const cookie = response.headers.get("Set-Cookie");
  assert.match(cookie, /Max-Age=0/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
});
test("saved listings stay disabled by default", async () => {
  const { default: worker } = await import("./worker.js");

  for (const method of ["GET", "POST", "DELETE"]) {
    const request = new Request(
      "https://example.com/api/saved-listings",
      { method }
    );

    const response = await worker.fetch(request, {
      SAVED_LISTINGS_ENABLED: "false"
    });

    assert.equal(response.status, 503, method);
    assert.deepEqual(await response.json(), {
      error: "Saved listings not enabled"
    });
  }
});
test("saved listings reject visitors without a session", async () => {
  const { default: worker } = await import("./worker.js");

  for (const method of ["GET", "POST", "DELETE"]) {
    const request = new Request(
      "https://example.com/api/saved-listings",
      { method }
    );

    const response = await worker.fetch(request, {
      SAVED_LISTINGS_ENABLED: "true",
      DB: {}
    });

    assert.equal(response.status, 401, method);
    assert.deepEqual(await response.json(), {
      error: "Authentication required"
    });
  }
});
test("saved listings use the authenticated user's ID", async () => {
  const { default: worker } = await import("./worker.js");
  const token = createSessionToken();
  const expectedHash = await hashSessionToken(token);
  const calls = [];

  const mockDB = {
    prepare(sql) {
      return {
        bind(...args) {
          calls.push({ sql, args });
          return {
            async first() {
              return { id: "user-A" };
            },
            async all() {
              return { results: [] };
            }
          };
        }
      };
    }
  };

  const request = new Request(
    "https://example.com/api/saved-listings",
    {
      method: "GET",
      headers: {
        Cookie: `jubilee_session=${token}`
      }
    }
  );

  const response = await worker.fetch(request, {
    DB: mockDB,
    SAVED_LISTINGS_ENABLED: "true"
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    listings: []
  });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].args[0], expectedHash);
  assert.equal(calls[1].args[0], "user-A");
  assert.match(calls[1].sql, /s\.user_id\s*=\s*\?/);
});
test("duplicate bookmark saves use INSERT OR IGNORE", async () => {
  const { default: worker } = await import("./worker.js");
  const token = createSessionToken();
  const writes = [];

  const mockDB = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              return sql.includes("FROM user_sessions")
                ? { id: "user-A" }
                : { id: "jubilee-test-001" };
            },
            async run() {
              writes.push({ sql, args });
              return { success: true };
            }
          };
        }
      };
    }
  };

  for (let i = 0; i < 2; i++) {
    const response = await worker.fetch(
      new Request("https://example.com/api/saved-listings", {
        method: "POST",
        headers: {
          Origin: "https://example.com",
          "Content-Type": "application/json",
          Cookie: `jubilee_session=${token}`
        },
        body: JSON.stringify({
          listingId: "jubilee-test-001"
        })
      }),
      { DB: mockDB, SAVED_LISTINGS_ENABLED: "true" }
    );

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { saved: true });
  }

  assert.equal(writes.length, 2);

  for (const write of writes) {
    assert.match(write.sql, /INSERT OR IGNORE INTO saved_listings/);
    assert.deepEqual(write.args, ["user-A", "jubilee-test-001"]);
  }
});
test("bookmark removal is scoped to the signed-in user", async () => {
  const { default: worker } = await import("./worker.js");
  const token = createSessionToken();
  const writes = [];

  const mockDB = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              return { id: "user-A" };
            },
            async run() {
              writes.push({ sql, args });
              return { success: true };
            }
          };
        }
      };
    }
  };

  const response = await worker.fetch(
    new Request("https://example.com/api/saved-listings", {
      method: "DELETE",
      headers: {
        Origin: "https://example.com",
        "Content-Type": "application/json",
        Cookie: `jubilee_session=${token}`
      },
      body: JSON.stringify({
        listingId: "jubilee-test-001",
        userId: "user-B"
      })
    }),
    { DB: mockDB, SAVED_LISTINGS_ENABLED: "true" }
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { removed: true });

  assert.equal(writes.length, 1);
  assert.match(writes[0].sql, /DELETE FROM saved_listings/);
  assert.match(writes[0].sql, /user_id\s*=\s*\?/);
  assert.deepEqual(writes[0].args, [
    "user-A",
    "jubilee-test-001"
  ]);
});
test("valid session identifies the correct user", async () => {
  const { default: worker } = await import("./worker.js");

  const token = createSessionToken();
  const expectedHash = await hashSessionToken(token);

  let queriedHash = null;

  const mockDB = {
    prepare(sql) {
      assert.match(sql, /FROM user_sessions/);
      assert.match(sql, /revoked_at IS NULL/);
      assert.match(sql, /julianday/);

      return {
        bind(hash) {
          queriedHash = hash;

          return {
            async first() {
              return {
                id: "jubilee-test-user-a",
                display_name: "Test User A",
                membership_tier: "free"
              };
            }
          };
        }
      };
    }
  };

  const response = await worker.fetch(
    new Request("https://example.com/api/auth/me", {
      headers: {
        Cookie: `jubilee_session=${token}`
      }
    }),
    { DB: mockDB }
  );

  assert.equal(response.status, 200);
  assert.equal(queriedHash, expectedHash);

  assert.deepEqual(await response.json(), {
    authenticated: true,
    user: {
      id: "jubilee-test-user-a",
      displayName: "Test User A",
      membershipTier: "free"
    }
  });
});
