#!/usr/bin/env node
// Deterministic public-surface denylist check. No network. Fails if any tracked
// file contains internal table names, server env var names, private repo paths,
// or internal domains.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const SELF = new Set(["scripts/public-denylist.mjs", ".github/workflows/public-denylist.yml"]);

const DENY = [
  // internal DB tables
  "certificate_signing_keys", "audit_vault_records", "rate_limits", "payment_receipts",
  "dataset_licenses", "decision_records", "public_decision_log", "log_checkpoints",
  "certificate_transparency_log", "artifact_registrations",
  // internal server env vars
  "DATABASE_URL", "STRIPE_WEBHOOK_SECRET", "STRIPE_SECRET_KEY", "CERT_SIGNING_KEY_ID",
  "AGENT_PAYMENT_GATE_ENABLED", "X402_LIVE_ENABLED", "MACHINE_PAYMENTS_LIVE_ENABLED",
  // private repo paths
  "certifieddata-platform", "apps/next-web/", "shared/metabot-content",
  // internal domains
  "usatmnet.com",
];

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0").filter((f) => f && !SELF.has(f));

let hits = 0;
for (const f of files) {
  let text;
  try { text = readFileSync(f, "utf8"); } catch { continue; }
  if (text.includes("\0")) continue; // binary
  text.split("\n").forEach((line, i) => {
    for (const tok of DENY) {
      if (line.includes(tok)) { console.error(`${f}:${i + 1}: denied token "${tok}"`); hits++; }
    }
  });
}
if (hits) { console.error(`\npublic-denylist: ${hits} violation(s)`); process.exit(1); }
console.log(`public-denylist: OK (${files.length} files checked)`);
