const resources = require("./_data/resources.js");
module.exports = { eleventyComputed: { permalink: () => (resources.quotes.live ? "/quotes/index.html" : false) } };
