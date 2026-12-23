// The plain pages Eleventy used to make for each item are not published (they were undesigned test pages).
// The content stays in the CMS and in the .json data files. Designed pages are made from src/*.njk.
module.exports = { eleventyComputed: { permalink: () => false } };
