/* Live article preview for the Blog posts collection.
   Loaded after decap-cms.js (see admin/index.html), which provides the global
   CMS object and the hyperscript helper h(). Uses only documented Decap
   preview APIs. Markdown is rendered by Decap's widgetFor(), so no raw HTML
   is injected. */
(function () {
  if (typeof CMS === "undefined" || typeof h === "undefined") { return; }

  CMS.registerPreviewStyle("/admin/css/preview.css");

  function formatDate(value) {
    if (!value) { return ""; }
    var d = (value instanceof Date) ? value : new Date(value);
    if (isNaN(d.getTime())) { return ""; }
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function BlogPreview(props) {
    var entry = props.entry;
    var get = function (key) { return entry.getIn(["data", key]); };
    var title = get("title");
    var subtitle = get("subtitle");
    var category = get("category");
    var date = formatDate(get("date"));
    var scripture = get("scripture");
    var scriptureText = get("scripture_text");
    var imagePath = get("featured_image");
    var image = imagePath ? props.getAsset(imagePath) : null;
    var tags = get("tags");
    var tagList = tags && tags.toJS ? tags.toJS() : [];
    tagList = tagList.filter(function (t) { return t && t !== "post"; });

    var meta = [];
    if (category) { meta.push(h("span", { className: "pv-category", key: "c" }, category)); }
    if (date) { meta.push(h("span", { className: "pv-date", key: "d" }, date)); }

    var hero = h("header", { className: "pv-hero" },
      h("div", { className: "pv-hero-inner" },
        meta.length ? h("div", { className: "pv-meta" }, meta) : null,
        h("h1", { className: "pv-title" }, title || "Untitled post"),
        subtitle ? h("p", { className: "pv-subtitle" }, subtitle) : null
      )
    );

    var scriptureBlock = (scripture || scriptureText)
      ? h("figure", { className: "pv-scripture" },
          scriptureText ? h("blockquote", null, scriptureText) : null,
          scripture ? h("figcaption", null, scripture) : null
        )
      : null;

    var article = h("article", { className: "pv-article" },
      h("div", { className: "pv-article-inner" },
        image ? h("figure", { className: "pv-image" }, h("img", { src: image.toString(), alt: title || "" })) : null,
        tagList.length ? h("div", { className: "pv-tags" }, tagList.map(function (t) { return h("span", { className: "pv-tag", key: t }, "#" + t); })) : null,
        scriptureBlock,
        h("div", { className: "pv-body" }, props.widgetFor("body") || h("p", { className: "pv-empty" }, "Start writing"))
      )
    );

    return h("div", { className: "pv-page" }, hero, article);
  }

  CMS.registerPreviewTemplate("blog", BlogPreview);
})();
