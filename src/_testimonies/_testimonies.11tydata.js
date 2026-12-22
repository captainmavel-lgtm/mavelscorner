// Stories are shown on /testimonies/ only once approved in the CMS. Never as separate pages.
module.exports = { eleventyComputed: { permalink: () => false } };
