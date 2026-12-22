const resources = require("./_data/resources.js");
module.exports = { eleventyComputed: { permalink: () => (resources.devotionals.live ? "/devotionals/index.html" : false) } };
