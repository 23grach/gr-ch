import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readBudgetConfig, scriptSources } from "../lib/budgets";

const config = readBudgetConfig(
  JSON.parse(readFileSync("config/budgets.json", "utf8")),
);

function pageHtmlPath(page: string): string {
  if (page === "/") {
    return ".next/server/app/index.html";
  }
  return `.next/server/app${page}.html`;
}

function gzipSize(filePath: string): number {
  return gzipSync(readFileSync(filePath)).length;
}

function measureJavascript(page: string): number {
  const html = readFileSync(pageHtmlPath(page), "utf8");
  const sources = scriptSources(html);
  if (sources.length === 0) {
    throw new Error(`No JavaScript files found for ${page}`);
  }
  let total = 0;
  for (const source of sources) {
    const filePath = `.next/${source.replace("/_next/", "")}`;
    if (!existsSync(filePath)) {
      throw new Error(`Missing script ${source} for ${page}`);
    }
    total += gzipSize(filePath);
  }
  return total;
}

async function freePort(): Promise<number> {
  return await new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not allocate a port"));
        return;
      }
      const port = address.port;
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(port);
      });
    });
  });
}

function chromePath(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/local/bin/google-chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("Chrome is required to measure first paint");
}

async function waitFor(url: string): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < 20000) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function measurePaint(url: string): Promise<{
  firstPaint: number;
  layoutShift: number;
}> {
  const debugPort = await freePort();
  const profile = mkdtempSync(join(tmpdir(), "gr-ch-paint-"));
  const chrome = spawn(
    chromePath(),
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--remote-allow-origins=*",
      `--user-data-dir=${profile}`,
      `--remote-debugging-port=${debugPort}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  try {
    await waitFor(`http://127.0.0.1:${debugPort}/json/version`);
    const version = (await (
      await fetch(`http://127.0.0.1:${debugPort}/json/version`)
    ).json()) as { webSocketDebuggerUrl: string };
    const socket = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      socket.addEventListener("open", () => resolve());
      socket.addEventListener("error", () =>
        reject(new Error("Chrome debugger connection failed")),
      );
    });
    const targets = (await (
      await fetch(`http://127.0.0.1:${debugPort}/json/list`)
    ).json()) as { webSocketDebuggerUrl: string; type: string }[];
    const pageTarget = targets.find((target) => target.type === "page");
    if (!pageTarget) {
      throw new Error("Chrome did not open a page");
    }
    socket.close();
    const page = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise<void>((resolve, reject) => {
      page.addEventListener("open", () => resolve());
      page.addEventListener("error", () =>
        reject(new Error("Chrome page connection failed")),
      );
    });
    let pageId = 0;
    const pagePending = new Map<
      number,
      { resolve: (value: unknown) => void; reject: (error: Error) => void }
    >();
    page.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data)) as {
        id?: number;
        result?: unknown;
        error?: { message: string };
      };
      if (!message.id) {
        return;
      }
      const waiter = pagePending.get(message.id);
      if (!waiter) {
        return;
      }
      pagePending.delete(message.id);
      if (message.error) {
        waiter.reject(new Error(message.error.message));
        return;
      }
      waiter.resolve(message.result);
    });
    function pageSend(method: string, params: Record<string, unknown> = {}) {
      const id = ++pageId;
      page.send(JSON.stringify({ id, method, params }));
      return new Promise((resolve, reject) => {
        pagePending.set(id, { resolve, reject });
      });
    }
    await pageSend("Page.enable");
    await pageSend("Page.navigate", { url });
    await pageSend("Runtime.evaluate", {
      expression: "document.fonts.ready.then(() => true)",
      awaitPromise: true,
    });
    const painted = (await pageSend("Runtime.evaluate", {
      expression: `new Promise((resolve, reject) => {
        const start = performance.now();
        let layoutShift = 0;
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              layoutShift += entry.value;
            }
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
        const ready = () =>
          document.querySelector(
            ".gr-custom-auth .gr-meta, .gr-custom-auth form, .gr-custom-auth button",
          );
        const finish = (firstPaint) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              observer.disconnect();
              resolve({ firstPaint, layoutShift });
            });
          });
        };
        const read = () => {
          const entry = performance.getEntriesByName("first-contentful-paint")[0];
          if (entry && ready()) {
            finish(entry.startTime);
            return;
          }
          if (performance.now() - start > 5000) {
            reject(new Error("first paint missing"));
            return;
          }
          requestAnimationFrame(read);
        };
        read();
      })`,
      awaitPromise: true,
      returnByValue: true,
    })) as { result: { value: { firstPaint: number; layoutShift: number } } };
    page.close();
    return painted.result.value;
  } finally {
    if (chrome.exitCode === null) {
      chrome.kill("SIGTERM");
      await new Promise<void>((resolve) => {
        chrome.once("exit", () => resolve());
      });
    }
    rmSync(profile, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 50,
    });
  }
}

async function main() {
  for (const page of config.pages) {
    const gzipBytes = measureJavascript(page);
    process.stdout.write(
      `${page} JavaScript gzip ${gzipBytes} / ${config.javascriptGzipBytes}\n`,
    );
    if (gzipBytes > config.javascriptGzipBytes) {
      throw new Error(
        `${page} JavaScript is ${gzipBytes} bytes gzipped, over the ${config.javascriptGzipBytes} budget`,
      );
    }
  }

  const port = await freePort();
  const server = spawn(
    process.execPath,
    ["node_modules/next/dist/bin/next", "start", "-p", String(port)],
    {
      stdio: "ignore",
      detached: true,
    },
  );
  try {
    await waitFor(`http://127.0.0.1:${port}/books`);
    for (const page of config.pages) {
      const paint = await measurePaint(`http://127.0.0.1:${port}${page}`);
      process.stdout.write(
        `${page} first paint ${paint.firstPaint.toFixed(1)}ms / ${config.firstPaintMs}ms\n`,
      );
      process.stdout.write(
        `${page} layout shift ${paint.layoutShift.toFixed(4)} / ${config.layoutShift}\n`,
      );
      if (paint.firstPaint > config.firstPaintMs) {
        throw new Error(
          `${page} first paint is ${paint.firstPaint.toFixed(1)}ms, over the ${config.firstPaintMs}ms budget`,
        );
      }
      if (paint.layoutShift > config.layoutShift) {
        throw new Error(
          `${page} layout shift is ${paint.layoutShift.toFixed(4)}, over the ${config.layoutShift} budget`,
        );
      }
    }
  } finally {
    if (server.pid && server.exitCode === null) {
      try {
        process.kill(-server.pid, "SIGTERM");
      } catch {
        server.kill("SIGTERM");
      }
      await new Promise<void>((resolve) => {
        server.once("exit", () => resolve());
      });
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Budget check failed";
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
