import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  renderBottlenecks,
  renderDocs,
  renderOverview,
  renderQueue,
  renderRoutingRules,
  renderVerification
} from "../src/services/render";
import { bottleneckLane, payload, queue, routingRules, summary, verification } from "../src/services/leadRouterService";

const root = path.resolve(process.cwd(), "site");
const domain = "revops.kineticgain.com";

const descriptions: Record<string, string> = {
  "queue/index.html": "Sample lead queue with owner, status and enrichment gaps, on sample data.",
  "routing-rules/index.html": "Sample lead routing rules and their conflicts, on sample data.",
  "bottlenecks/index.html": "Speed-to-lead and routing bottlenecks in the sample queue.",
  "verification/index.html": "What this demonstration does and does not claim about its sample lead data.",
  "docs/index.html": "Routes and JSON payloads of the RevOps Lead Router sample.",
};

function describe(route: string, html: string) {
  const text = descriptions[route.replace(/\\/g, "/")];
  return text ? html.replace(/((?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*"/g, `$1${text}"`) : html;
}

async function write(relativePath: string, content: string) {
  const target = path.join(root, relativePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content, "utf8");
}

async function main() {
  const pages = [
    { route: "index.html", html: renderOverview() },
    { route: "queue/index.html", html: renderQueue() },
    { route: "routing-rules/index.html", html: renderRoutingRules() },
    { route: "bottlenecks/index.html", html: renderBottlenecks() },
    { route: "verification/index.html", html: renderVerification() },
    { route: "docs/index.html", html: renderDocs() }
  ];

  for (const page of pages) {
    await write(page.route, describe(page.route, page.html));
  }

  const json = [
    { route: "api/dashboard/summary/index.json", data: summary() },
    { route: "api/queue/index.json", data: queue() },
    { route: "api/routing-rules/index.json", data: routingRules() },
    { route: "api/bottlenecks/index.json", data: bottleneckLane() },
    { route: "api/verification/index.json", data: verification() },
    { route: "api/sample/index.json", data: payload() }
  ];

  for (const item of json) {
    await write(item.route, `${JSON.stringify(item.data, null, 2)}\n`);
  }

  await write("404.html", `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | RevOps Lead Router</title><style>:root{color-scheme:light dark}body{font-family:system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 24px;line-height:1.5}a{color:inherit}</style></head><body><main><h1>Page not found</h1><p><a href="/">Back to the RevOps Lead Router overview</a></p></main></body></html>
`);
  await write("CNAME", `${domain}\n`);
  await write("robots.txt", `User-agent: *\nAllow: /\nSitemap: https://${domain}/sitemap.xml\n`);
  await write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
      .map((page) => {
        const route = page.route === "index.html" ? "" : page.route.replace(/index\.html$/, "");
        return `  <url><loc>https://${domain}/${route}</loc></url>`;
      })
      .join("\n")}\n</urlset>\n`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
