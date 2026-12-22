const resources = require("./_data/resources.js");
module.exports = { eleventyComputed: { permalink: () => (resources.ebooks.live ? "/ebooks/index.html" : false) } };
