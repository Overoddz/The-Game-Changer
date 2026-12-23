import { beforeAll } from "vitest";
import { env } from "cloudflare:test";
import schema from "../test-schema.sql?raw";

beforeAll(async () => {
  // D1 already enforces foreign keys.
  const statements = schema
    .replace(/PRAGMA foreign_keys\s*=\s*ON\s*;/gi, "")
    .split(";")
    .map(statement => statement.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await env.DB.prepare(statement).run();
  }
});
