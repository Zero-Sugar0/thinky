import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { buildRequest } from "../agent/lib/chusky.ts";

const toolNames = readdirSync(new URL("../agent/native/", import.meta.url))
  .filter(file => file.startsWith("chusky_") && file.endsWith(".ts"))
  .map(file => file.slice(0, -3));

test("every browser tool has a route in the client", () => {
  assert.equal(toolNames.length, 43);
  for (const name of toolNames) {
    const spec = buildRequest(name, { tabId: "t1", loginId: "l1", attachmentId: "a1", filename: "f", label: "x", cardId: "c", ref: "r", selector: "s", offset: 0 }, "user-1", "default");
    assert.ok(["GET", "POST", "PUT", "DELETE"].includes(spec.method), name);
    assert.ok(spec.path.length > 0, name);
  }
});

test("routes are scoped to the owner, never a shared user", () => {
  const spec = buildRequest("chusky_list_tabs", {}, "owner-42", "default");
  assert.ok(spec.path.includes("userId=owner-42"));
});

test("purchase, payment, card, login-deletion, and cookie tools require approval", () => {
  const gated = toolNames.filter(name =>
    /approval:\s*always\(\)/.test(readFileSync(new URL(`../agent/native/${name}.ts`, import.meta.url), "utf8")),
  ).sort();
  assert.deepEqual(gated, [
    "chusky_buy",
    "chusky_card_enrol",
    "chusky_import_cookies",
    "chusky_pay_arm",
    "chusky_pay_confirm_order",
    "chusky_pay_disarm",
    "chusky_vault_delete_login",
  ]);
});
