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
