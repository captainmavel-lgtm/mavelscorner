// The Support page exists only while "live" is true in src/_data/support.json.
// When false, /donate/ is not built and the live site shows its normal 404 page.
module.exports = {
  eleventyComputed: {
    permalink: (data) => (data.support && data.support.live ? "/donate/index.html" : false),
  },
};
