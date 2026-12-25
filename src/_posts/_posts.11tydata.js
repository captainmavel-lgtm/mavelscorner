// Scheduled publishing. A post dated in the future gets no page and stays out of every list
// (homepage, blog, podcast feed, sitemap). The scheduled function rebuilds the site once that
// moment has passed and the post appears. Posts dated now or earlier are unaffected.
const isFuture = (data) => data.page.date.getTime() > Date.now();

module.exports = {
  eleventyComputed: {
    layout: (data) => (isFuture(data) ? false : "post.njk"),
    permalink: (data) => (isFuture(data) ? false : "/blog/" + data.page.fileSlug + "/"),
    eleventyExcludeFromCollections: (data) => isFuture(data),
  },
};
