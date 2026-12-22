const resources = require("./_data/resources.js");
module.exports = { eleventyComputed: { permalink: () => (resources.testimonies.live ? "/testimonies/index.html" : false) } };
