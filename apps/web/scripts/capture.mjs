// Takes a screenshot of one screen of the running web app, signed in as the demo employee.
//
//   npm run capture -w @cafeteria/web -- <path> <out>
//
// <path> is the route ("/"), <out> the image file to write (relative paths are read from where
// npm was run). The app must already be running (`npm run dev`); CAPTURE_BASE_URL overrides
// http://localhost:5173. Needs Playwright's Chromium once per machine: `npx playwright install chromium`.
//
// Signs in as the seed's demo employee (apps/api/src/db/seed.ts) through the API, and puts the
// session where the app keeps it — sessionStorage (src/api.ts) — before the page loads.

import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const [arg, out] = process.argv.slice(2);
if (!arg || !out) {
  console.error("usage: capture <path> <out>");
  process.exit(2);
}
const path = routeOf(arg);

const base = process.env.CAPTURE_BASE_URL ?? "http://localhost:5173";
const target = resolve(process.env.INIT_CWD ?? process.cwd(), out);
const DEMO = { email: "ana.torres@cafeteria.test", pin: "1234" };

const res = await fetch(new URL("/api/auth/sign-in", base), {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(DEMO),
}).catch((e) => {
  console.error(`capture: the app does not answer at ${base} — ${e.message}`);
  process.exit(1);
});
if (!res.ok) {
  console.error(`capture: sign-in failed — the API answered ${res.status}`);
  process.exit(1);
}
const session = await res.json();

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(({ token, name }) => {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("name", name);
  }, session);
  await page.goto(new URL(path, base).toString(), { waitUntil: "networkidle" });
  if (await page.locator("form input[type=password]").count()) {
    console.error("capture: the page is still the sign-in form");
    process.exit(1);
  }
  mkdirSync(dirname(target), { recursive: true });
  await page.screenshot({ path: target, fullPage: true });
  console.log(target);
} finally {
  await browser.close();
}

// Git Bash on Windows turns a route such as "/" into "C:/Program Files/Git/" before node sees it;
// cygpath turns it back. Any other argument is the route as given.
function routeOf(value) {
  if (!process.env.MSYSTEM || !/^[A-Za-z]:[\\/]/.test(value)) return value;
  try {
    return execFileSync("cygpath", ["-u", value], { encoding: "utf8" }).trim();
  } catch {
    console.error(`capture: "${value}" is not a route — pass it as "/", or with MSYS_NO_PATHCONV=1`);
    process.exit(2);
  }
}
