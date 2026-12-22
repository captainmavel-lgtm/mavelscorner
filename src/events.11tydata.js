const resources = require("./_data/resources.js");
module.exports = { eleventyComputed: { permalink: () => (resources.events.live ? "/events/index.html" : false) } };
