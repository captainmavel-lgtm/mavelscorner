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

    var metaLine = date ? [date] : [];
    var photo = image
      ? h("figure", { className: "pv-photo" }, h("div", { className: "pv-photo-frame" }, h("img", { src: image.toString(), alt: "" })))
      : null;

    var scriptureBlock = (scripture || scriptureText)
      ? h("figure", { className: "pv-verse", style: { marginInline: 0 } },
          scriptureText ? h("p", null, scriptureText) : null,
          scripture ? h("cite", null, scripture) : null
        )
      : null;

    var header = h("header", null,
      h("div", { className: "pv-col" },
        h("p", { className: "pv-top" }, h("span", { className: "pv-category" }, category || "Category")),
        h("h1", { className: "pv-title" }, title || "Untitled post"),
        subtitle ? h("p", { className: "pv-subtitle" }, subtitle) : null,
        metaLine.length ? h("p", { className: "pv-meta" }, metaLine.join(" ")) : null
      ),
      photo
    );

    var body = h("article", { className: "pv-col" },
      scriptureBlock,
      h("div", { className: "pv-body" }, props.widgetFor("body") || h("p", { className: "pv-empty" }, "Start writing to see your message here."))
    );

    return h("div", { className: "pv-page" }, header, body);
  }

  CMS.registerPreviewTemplate("blog", BlogPreview);
})();
