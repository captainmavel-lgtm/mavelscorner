const fs = require("fs");
const path = require("path");

module.exports = function(eleventyConfig) {

  // The Support page (src/donate.njk) is built on previews and branch deploys only. Live site: not built, so /donate/ shows the 404 page.
  if (process.env.CONTEXT === "production") eleventyConfig.ignores.add("src/donate.njk");

  eleventyConfig.addPassthroughCopy("src/admin");
  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/_redirects");
  eleventyConfig.addPassthroughCopy("src/robots.txt");
  eleventyConfig.addPassthroughCopy("src/assets/css");
  eleventyConfig.addPassthroughCopy("src/assets/js");
  eleventyConfig.addPassthroughCopy("src/seasonal");
  eleventyConfig.addPassthroughCopy({ "src/*.ico": "/" });
  eleventyConfig.addPassthroughCopy({ "src/*.png": "/" });
  eleventyConfig.addPassthroughCopy({ "src/*.webmanifest": "/" });


  /* ── Cache busting ─────────────────────────────────────────
     Every CSS, script and brand image address in the built pages gets ?v=<hash of the file>,
     so a changed file always has a new address and old copies are never reused.
     Uploads from the CMS (/images/uploads) are not touched. */
  const crypto = require("crypto");
  const hashCache = {};
  const fileHash = (urlPath) => {
    if (!(urlPath in hashCache)) {
      const f = path.join("src", urlPath);
      hashCache[urlPath] = fs.existsSync(f) ? crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 10) : null;
    }
    return hashCache[urlPath];
  };
  eleventyConfig.addTransform("assetVersion", function (content, outputPath) {
    if (!outputPath || !outputPath.endsWith(".html")) return content;
    return content.replace(/(?<=["'\s,(])(\/(?:assets\/(?:css|js)|images\/brand(?:\/platforms)?)\/[A-Za-z0-9._-]+\.(?:css|js|png|jpg|webp|svg))(?![?\w])/g, (m, p) => {
      const h = fileHash(p);
      return h ? p + "?v=" + h : m;
    });
  });

  /* Seasonal experience (Christmas 2026, New Year 2027): two small scripts on every public page.
     They do nothing unless a season is active. Not added to the CMS or other admin pages. */
  eleventyConfig.addTransform("seasonalScripts", function (content, outputPath) {
    if (!outputPath || !outputPath.endsWith(".html") || /[\\/]admin[\\/]/.test(outputPath)) return content;
    if (!content.includes("</body>")) return content;
    const v = (f) => fileHash("/seasonal/" + f) || "0";
    const tags = '<script src="/seasonal/season-config.js?v=' + v("season-config.js") + '" defer></script>' +
                 '<script src="/seasonal/seasonal.js?v=' + v("seasonal.js") + '" defer></script>';
    return content.replace("</body>", tags + "</body>");
  });

  eleventyConfig.addFilter("readableDate", (dateObj) => {
    const d = new Date(dateObj);
    return d.toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
    });
  });
  
  eleventyConfig.addFilter("pluck", (arr, key) => arr.filter((x) => x.available !== false).map((x) => x[key]));
  eleventyConfig.addFilter("approved", (arr) => arr.filter((x) => x.data.approved === true));
  eleventyConfig.addFilter("upcoming", (arr) => { const t = new Date().toISOString().slice(0, 10); return arr.filter((x) => new Date(x.data.event_date).toISOString().slice(0, 10) >= t).sort((a, b) => new Date(a.data.event_date) - new Date(b.data.event_date)); });
  eleventyConfig.addFilter("skip", (array, n) => array.slice(n));
  eleventyConfig.addFilter("truncate", (str, len) =>
    str && str.length > len ? str.slice(0, len) + "…" : str
  );


  /* ── Phase 2 editorial helpers ─────────────────────────── */
  // Reading time from the real article text (about 210 words a minute).
  eleventyConfig.addFilter("readingTime", (item) => {
    const raw = (item && item.template && item.template.frontMatter && item.template.frontMatter.content) || "";
    const words = raw.replace(/[#>*_`\[\]()]/g, " ").split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 210));
  });

  // True only when the featured image path points at a file that exists in the project.
  eleventyConfig.addFilter("imageOk", (p) => !!p && typeof p === "string" && fs.existsSync(path.join("src", p)));

  // Newest first copy of any collection.
  eleventyConfig.addFilter("newestFirst", (arr) => [...arr].sort((a, b) => b.date - a.date));

  // Find one post by its short slug or by the full file name slug the CMS stores.
  const matches = (post, value) => !!value && (post.fileSlug === value || post.inputPath.endsWith("/" + value + ".md"));
  eleventyConfig.addFilter("findPost", (arr, value) => arr.find((p) => matches(p, value)));
  eleventyConfig.addFilter("pickPosts", (arr, values) =>
    (values || []).map((v) => arr.find((p) => matches(p, v))).filter(Boolean)
  );
  eleventyConfig.addFilter("without", (arr, exclude) => {
    const skip = new Set((exclude || []).filter(Boolean).map((p) => p.inputPath));
    return arr.filter((p) => !skip.has(p.inputPath));
  });

  // Related reading: posts that share a curated journey, topped up from the same category.
  eleventyConfig.addFilter("related", (post, arr, journeys, count) => {
    const mine = new Set();
    (journeys || []).forEach((j) => { if ((j.posts || []).some((v) => matches(post, v))) (j.posts || []).forEach((v) => mine.add(v)); });
    if (post.data.season) arr.forEach((p) => { if (p.data.season === post.data.season) mine.add(p.fileSlug); });
    const out = [];
    arr.forEach((p) => { if (p.inputPath !== post.inputPath && [...mine].some((v) => matches(p, v))) out.push(p); });
    if (out.length < count) {
      arr.forEach((p) => {
        if (out.length < count && p.inputPath !== post.inputPath && !out.includes(p) && p.data.category === post.data.category) out.push(p);
      });
    }
    return out.sort((a, b) => b.date - a.date).slice(0, count);
  });

  // Seasons ("journeys") that have at least one real article. An article joins a season when it is
  // listed in journeys.json or when its CMS "Season" field names that season.
  eleventyConfig.addFilter("liveJourneys", (journeys, arr) => {
    const list = (journeys || []).map((j) => {
      const items = (j.posts || []).map((v) => arr.find((p) => matches(p, v))).filter(Boolean);
      arr.forEach((p) => { if (p.data.season === j.key && !items.includes(p)) items.push(p); });
      return { ...j, items };
    });
    const placed = new Set();
    list.forEach((j) => j.items.forEach((p) => placed.add(p.inputPath)));
    const rest = arr.filter((p) => !placed.has(p.inputPath));
    // A message with no season shows in no season, so say so loudly in the build log.
    rest.forEach((p) => console.warn("[seasons] NO SEASON SET: " + p.inputPath + " (choose a Season in the CMS)"));
    return list.filter((j) => j.items.length > 0);
  });

  // Netlify Image CDN address for smaller copies of uploaded photographs.
  eleventyConfig.addFilter("imgw", (p, w) => "/.netlify/images?url=" + encodeURIComponent(p) + "&w=" + w + "&fm=webp&q=80");

  // Lighter copies for the image's plain address (browsers that ignore srcset) and for social sharing previews (JPEG, about 1200 wide).
  eleventyConfig.addFilter("imgsrc", (p) => "/.netlify/images?url=" + encodeURIComponent(p) + "&w=1000&fm=webp&q=80");
  eleventyConfig.addFilter("ogimg", (p) => "https://mavelscorner.blog/.netlify/images?url=" + encodeURIComponent(p) + "&w=1200&fm=jpg&q=80");

  // Square copy of an article photograph (centre crop) for episode artwork on the website and phone lock screens.
  eleventyConfig.addFilter("imgsq", (p, w) => "/.netlify/images?url=" + encodeURIComponent(p) + "&w=" + w + "&h=" + w + "&fit=cover&fm=webp&q=80");

  // Show a Scripture reference without a leading dash (display only; the article is untouched).
  eleventyConfig.addFilter("ref", (s) => (s || "").replace(/^[\u2014\u2013-]\s*/, ""));

  // Scripture list for the weekly rotation on the homepage.
  // Verses for "Scripture of the moment". With a list of article slugs (CMS: Homepage selections) only
  // those articles are used, in the order given; with none, every article with a short verse is used.
  eleventyConfig.addFilter("verseData", (arr, slugs) => {
    const usable = (p) => p.data.scripture_text && p.data.scripture_text.length <= 230;
    const list = (slugs && slugs.length) ? arr.filter((p) => slugs.some((v) => matches(p, v))) : arr;
    // Display only: turn straight quotation marks around the verse into curly ones, like the rest of the site.
    const curly = (t) => t.trim().replace(/^"/, "\u201C").replace(/"$/, "\u201D");
    return list.filter(usable).map((p) => ({ t: curly(p.data.scripture_text), r: (p.data.scripture || "").replace(/^[\u2014\u2013-]\s*/, ""), u: p.url }));
  });
  // Display only: straight quotation marks around a verse become curly ones. The stored text is not changed.
  eleventyConfig.addFilter("curlyQuotes", (t) => String(t || "").trim().replace(/^"/, "\u201C").replace(/"$/, "\u201D"));
  eleventyConfig.addFilter("jsonSafe", (v) => JSON.stringify(v).replace(/</g, "\\u003c"));
  eleventyConfig.addFilter("head", (arr, n) => arr.slice(0, n));
  eleventyConfig.addFilter("concat", (a, b) => a.concat(b));

  // The scripture for this week, rotated through the real articles (newest first).
  eleventyConfig.addFilter("weekIndex", (len) => Math.floor(Date.now() / 604800000) % Math.max(len, 1));

  // Scheduled posts: future dated posts are skipped by src/_posts/_posts.11tydata.js.
  // /scheduled.json lists only their dates, so netlify/functions/publish-scheduled.js knows when to rebuild.
  // They are read straight from the files because skipped posts are not in any collection.
  eleventyConfig.addGlobalData("scheduledDates", () => {
    const matter = require("gray-matter");
    const dir = path.join("src", "_posts");
    return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
      const d = matter(fs.readFileSync(path.join(dir, f), "utf8")).data.date;
      return d ? new Date(d) : null;
    }).filter((d) => d && d.getTime() > Date.now()).map((d) => d.toISOString()).sort();
  });

  eleventyConfig.addCollection("event", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/_events/*.md");
  });

  eleventyConfig.addCollection("ebook", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/_ebooks/*.md");
  });

  eleventyConfig.addCollection("quote", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/_quotes/*.md");
  });

  eleventyConfig.addCollection("devotional", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/_devotionals/*.md");
  });

  eleventyConfig.addCollection("testimony", function(collectionApi) {
    return collectionApi.getFilteredByGlob("src/_testimonies/*.md");
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};
