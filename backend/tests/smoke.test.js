import test from "node:test";
import assert from "node:assert";
import { rulesCheck } from "../src/utils/check.js";

test("password rule", () => {
  assert.strictEqual(rulesCheck("short"), false);
  assert.strictEqual(rulesCheck("long-enough-password"), true);
});
