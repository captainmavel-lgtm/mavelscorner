/* Which resource pages are public. A page is built only when it has meaningful published content,
   so no empty page is ever reachable and nothing unapproved appears. Rules:
   devotionals, ebooks, quotes: at least 2 published items
   events: at least 1 event dated today or later
   testimonies: at least 1 item with "approved" switched on in the CMS */
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

function read(dir) {
  const full = path.join(__dirname, "..", dir);
  if (!fs.existsSync(full)) return [];
  return fs.readdirSync(full).filter((f) => f.endsWith(".md")).map((f) => matter(fs.readFileSync(path.join(full, f), "utf8")).data);
}
const today = new Date().toISOString().slice(0, 10);
const pages = [
  { key: "devotionals", label: "Devotionals", url: "/devotionals/", live: read("_devotionals").length + ((process.env.CONTEXT === "branch-deploy" || process.env.MC_PREVIEW_SAMPLES === "1") ? read("_preview-samples").length : 0) >= 2 },
  { key: "ebooks", label: "Ebooks", url: "/ebooks/", live: read("_ebooks").length >= 2 },
  { key: "events", label: "Events", url: "/events/", live: read("_events").filter((e) => e.event_date && new Date(e.event_date).toISOString().slice(0, 10) >= today).length >= 1 },
  { key: "quotes", label: "Quotes", url: "/quotes/", live: read("_quotes").length >= 2 },
  { key: "testimonies", label: "Testimonies", url: "/testimonies/", live: read("_testimonies").filter((t) => t.approved === true).length >= 1 },
];
const out = { nav: pages.filter((p) => p.live) };
pages.forEach((p) => { out[p.key] = p; });
module.exports = out;
