// Chooses a season for an article that has no season yet. Each season in journeys.json lists "cues"
// (words that typically belong to it). The article's title, subtitle, excerpt and text are scored
// against each season's cues and the best match wins. It always returns one season, so no article
// is left out. Choosing the Season field in the CMS overrides this.
const fs = require("fs");

const words = (t) => String(t || "").toLowerCase().match(/[a-z']+/g) || [];

function readPost(p) {
  const fm = p.data || {};
  let body = "";
  try { body = fs.readFileSync(p.inputPath, "utf8").replace(/^---[\s\S]*?\n---/, ""); } catch (e) {}
  return { title: words(fm.title), subtitle: words(fm.subtitle), excerpt: words(fm.excerpt), body: words(body) };
}

function choose(seasons, doc) {
  let best = null, bestScore = -1;
  seasons.forEach((s) => {
    const cues = new Set(s.cues || []);
    const hits = (w) => w.filter((x) => cues.has(x)).length;
    const score = 5 * hits(doc.title) + 3 * hits(doc.subtitle) + 3 * hits(doc.excerpt) + (100 * hits(doc.body)) / Math.max(doc.body.length, 1);
    if (score > bestScore) { bestScore = score; best = s.key; }
  });
  return best;
}

module.exports = { readPost, choose };
