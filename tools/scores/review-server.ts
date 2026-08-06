import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { OperatorDatabase } from "./db";
import { listReports } from "./db";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function respond(response: ServerResponse, status: number, body: string, contentType = "text/html; charset=utf-8"): void {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
  });
  response.end(body);
}

function filterReports(reports: ReturnType<typeof listReports>, search: string, city: string): ReturnType<typeof listReports> {
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const normalizedCity = city.trim().toLocaleLowerCase();
  return reports.filter((report) => {
    const matchesSearch = !normalizedSearch || `${report.name} ${report.summary} ${report.audience}`.toLocaleLowerCase().includes(normalizedSearch);
    const matchesCity = !normalizedCity || report.city.toLocaleLowerCase().includes(normalizedCity);
    return matchesSearch && matchesCity;
  });
}

function renderReports(reports: ReturnType<typeof listReports>, search: string, city: string): string {
  const cards = reports.map((report) => `
    <article>
      <h2>${escapeHtml(report.name)} <small>${report.score}/100</small></h2>
      <p>${escapeHtml(report.city)} · ${escapeHtml(report.audience)} · ${report.confidence}% confidence</p>
      <p>${escapeHtml(report.summary || "No summary recorded.")}</p>
      <details><summary>Signals and watch-outs</summary>
        <pre>${escapeHtml(JSON.stringify({ signals: report.signals, goodSigns: report.goodSigns, watchOuts: report.watchOuts }, null, 2))}</pre>
      </details>
    </article>`).join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demeter score reports</title><style>body{font:16px system-ui;max-width:960px;margin:40px auto;padding:0 20px;background:#f7f2e9;color:#29231e}article{background:#fffaf1;border:1px solid #d7c8b2;padding:20px;margin:14px 0}h1{font-size:2rem}h2{display:flex;justify-content:space-between;gap:1rem}small{color:#17613c}pre{overflow:auto;background:#29231e;color:#fffaf1;padding:16px}form{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0}input,button{font:inherit;padding:8px}button{cursor:pointer}</style></head><body><p>LOCAL OPERATOR TOOL</p><h1>Precomputed Demeter score reports</h1><form method="get"><label>Search <input name="q" value="${escapeHtml(search)}" maxlength="120"></label><label>City <input name="city" value="${escapeHtml(city)}" maxlength="120"></label><button type="submit">Filter</button><a href="/">Reset</a></form><p>${reports.length.toLocaleString()} matching reports loaded from SQLite. This browser cannot run models or promote releases.</p>${cards || "<p>No reports match the current filters.</p>"}</body></html>`;
}

function isLoopback(request: IncomingMessage): boolean {
  const address = request.socket.remoteAddress;
  return address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1";
}

export async function startReviewServer(database: OperatorDatabase): Promise<void> {
  const server = createServer((request, response) => {
    try {
      if (!isLoopback(request)) {
        respond(response, 403, "Forbidden", "text/plain; charset=utf-8");
        return;
      }
      const url = new URL(request.url || "/", "http://127.0.0.1");
      if (request.method !== "GET" || url.pathname !== "/") {
        respond(response, 404, "Not found", "text/plain; charset=utf-8");
        return;
      }
      const search = (url.searchParams.get("q") || "").slice(0, 120);
      const city = (url.searchParams.get("city") || "").slice(0, 120);
      const reports = filterReports(listReports(database), search, city);
      respond(response, 200, renderReports(reports, search, city));
    } catch {
      respond(response, 500, "Report browser failed", "text/plain; charset=utf-8");
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Review server failed to bind a local port.");
  console.log(`Demeter report browser: http://127.0.0.1:${address.port}`);
  const close = () => { database.close(); server.close(); };
  process.once("SIGINT", close);
  process.once("SIGTERM", close);
}
