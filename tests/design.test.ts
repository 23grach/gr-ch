import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readBudgetConfig, scriptSources } from "../lib/budgets";
import {
  alertAmount,
  crossedAlert,
  readUsageAlertConfig,
} from "../lib/usage-alerts";

test("budget config keeps the JavaScript and first-paint limits", () => {
  const config = readBudgetConfig(
    JSON.parse(readFileSync("config/budgets.json", "utf8")),
  );
  assert.equal(config.javascriptGzipBytes, 160000);
  assert.equal(config.firstPaintMs, 1800);
  assert.equal(config.layoutShift, 0.1);
  assert.deepEqual(config.pages, ["/books"]);
});

test("scriptSources skips nomodule polyfills", () => {
  const html = `
    <script src="/_next/static/chunks/app.js" async=""></script>
    <script src="/_next/static/chunks/polyfill.js" noModule=""></script>
  `;
  assert.deepEqual(scriptSources(html), ["/_next/static/chunks/app.js"]);
});

test("usage alerts fire at 50% of each free limit", () => {
  const config = readUsageAlertConfig(
    JSON.parse(readFileSync("config/usage-alerts.json", "utf8")),
  );
  assert.equal(config.threshold, 0.5);
  const transfer = config.limits.find(
    (limit) => limit.id === "vercel-fast-data-transfer",
  );
  assert.ok(transfer);
  assert.equal(alertAmount(transfer, config.threshold), 50);
  assert.equal(crossedAlert(49.9, transfer, config.threshold), false);
  assert.equal(crossedAlert(50, transfer, config.threshold), true);
  const snapshots = config.limits.find((limit) => limit.id === "neon-snapshots");
  assert.ok(snapshots);
  assert.equal(alertAmount(snapshots, config.threshold), 0.5);
  assert.equal(crossedAlert(0.4, snapshots, config.threshold), false);
  assert.equal(crossedAlert(0.5, snapshots, config.threshold), true);
  const storage = config.limits.find((limit) => limit.id === "neon-storage");
  assert.ok(storage);
  assert.equal(alertAmount(storage, config.threshold), 0.5);
  assert.equal(crossedAlert(0.49, storage, config.threshold), false);
  assert.equal(crossedAlert(0.5, storage, config.threshold), true);
});

test("usage alert config rejects a threshold other than 50%", () => {
  assert.throws(
    () =>
      readUsageAlertConfig({
        threshold: 0.8,
        limits: [],
      }),
    /50%/,
  );
});

test("token file defines light and dark grayscale colors", () => {
  const tokens = readFileSync("app/tokens.css", "utf8");
  assert.match(tokens, /--background: #ffffff;/);
  assert.match(tokens, /--text: #171717;/);
  assert.match(tokens, /--background: #000000;/);
  assert.match(tokens, /--text: #ededed;/);
  assert.match(tokens, /--font-sans:/);
  assert.match(tokens, /--font-mono:/);
  assert.doesNotMatch(tokens, /#[0-9a-fA-F]{3,8}.*accent/);
});

test("page CSS uses tokens and keeps links underlined", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /text-decoration: underline;/);
  assert.match(css, /color: var\(--text\);/);
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}/);
  assert.match(css, /@import "tailwindcss\/theme.css"/);
  assert.match(css, /@import "tailwindcss\/utilities.css"/);
  assert.doesNotMatch(css, /@import "tailwindcss";/);
  assert.match(css, /--foreground: var\(--text\);/);
  assert.match(css, /--primary: var\(--text\);/);
  assert.match(css, /font-family: inherit;/);
  assert.match(css, /button\[data-slot="button"\]/);
  assert.match(
    css,
    /\[data-slot="toggle-group-item"\]\[aria-pressed="true"\]/,
  );
  assert.match(css, /prefers-color-scheme: dark/);
  assert.doesNotMatch(css, /oklch\(/);
  assert.doesNotMatch(css, /\.dark \{/);
  assert.match(css, /align-self: start;/);
  assert.match(css, /position: sticky;/);
  assert.match(css, /\.gr-meta,\n\.gr-caption \{[\s\S]*color: var\(--text-muted\);/);
  assert.match(css, /\.gr-custom-book-dialog \{[\s\S]*background: var\(--background\);/);
  assert.match(
    readFileSync("app/tokens.css", "utf8"),
    /--backdrop: rgb\(23 23 23 \/ 0\.4\);/,
  );
  assert.match(
    readFileSync("app/tokens.css", "utf8"),
    /--backdrop: rgb\(0 0 0 \/ 0\.72\);/,
  );
  assert.match(css, /select:focus-visible/);
  assert.match(
    readFileSync("components.json", "utf8"),
    /"ui": "@\/components\/ui"/,
  );
});
