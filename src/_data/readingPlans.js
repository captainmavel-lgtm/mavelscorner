/* The four Devotional Reading Plans, exactly as written for the app (src/_data/devotional-plans.json).
   Added here: a short web address (slug) and an optional cover photo (src/_data/readingPlanCovers.json,
   matched by plan id, never by position). A plan without a cover shows as a text-only card. The plan text is not changed. */
const raw = require("./devotional-plans.json");
const covers = require("./readingPlanCovers.json");
module.exports = raw.plans.map((p) => ({
  ...p,
  slug: p.id.replace(/-\d+day$/, ""),
  cover: covers[p.id] && covers[p.id].image ? covers[p.id] : null,
}));
