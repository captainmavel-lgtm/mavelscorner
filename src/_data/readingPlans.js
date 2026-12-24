/* The four Devotional Reading Plans, exactly as written for the app (src/_data/devotional-plans.json).
   Added here: a short web address (slug) and an optional cover photo (src/_data/readingPlanCovers.json,
   matched by plan id, never by position). A plan without a cover shows as a text-only card.
   The cover address gets ?v=<hash of the file>, so a replaced photo is never shown from an old cached copy.
   The plan text is not changed. */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const raw = require("./devotional-plans.json");
const covers = require("./readingPlanCovers.json");
const cover = (c) => {
  if (!c || !c.image) return null;
  const f = path.join(__dirname, "..", c.image);
  const v = fs.existsSync(f) ? "?v=" + crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 10) : "";
  return { ...c, image: c.image + v };
};
module.exports = raw.plans.map((p) => ({ ...p, slug: p.id.replace(/-\d+day$/, ""), cover: cover(covers[p.id]) }));
