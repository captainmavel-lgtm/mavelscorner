/* The four Devotional Reading Plans, exactly as written for the app (src/_data/devotional-plans.json).
   Only a short web address (slug) is added here; the plan text is not changed. */
const raw = require("./devotional-plans.json");
module.exports = raw.plans.map((p) => ({ ...p, slug: p.id.replace(/-\d+day$/, "") }));
