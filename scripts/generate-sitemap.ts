import { writeFileSync } from "fs";
import { resolve } from "path";

const BASE_URL = "https://achara-voice-guide.lovable.app";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const entries: SitemapEntry[] = [
  { path: "/", changefreq: "weekly", priority: "1.0" },
  { path: "/auth", changefreq: "monthly", priority: "0.9" },
  { path: "/about", changefreq: "monthly", priority: "0.7" },
  { path: "/resources", changefreq: "weekly", priority: "0.7" },
  { path: "/install", changefreq: "monthly", priority: "0.6" },
  { path: "/study", changefreq: "weekly", priority: "0.8" },
  { path: "/focus", changefreq: "weekly", priority: "0.8" },
  { path: "/focus/timer", changefreq: "weekly", priority: "0.7" },
  { path: "/focus/music", changefreq: "weekly", priority: "0.7" },
  { path: "/focus/analysis", changefreq: "weekly", priority: "0.6" },
  { path: "/focus/meetings", changefreq: "weekly", priority: "0.6" },
  { path: "/focus/history", changefreq: "weekly", priority: "0.5" },
  { path: "/routines", changefreq: "weekly", priority: "0.7" },
  { path: "/more", changefreq: "monthly", priority: "0.5" },
];

function generateSitemap(items: SitemapEntry[]) {
  const urls = items.map((e) =>
    [
      `  <url>`,
      `    <loc>${BASE_URL}${e.path}</loc>`,
      e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
      e.priority ? `    <priority>${e.priority}</priority>` : null,
      `  </url>`,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...urls,
    `</urlset>`,
  ].join("\n");
}

writeFileSync(resolve("public/sitemap.xml"), generateSitemap(entries));
console.log(`sitemap.xml written (${entries.length} entries)`);
