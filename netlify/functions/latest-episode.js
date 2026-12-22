/**
 * MAVEL'S CORNER: LATEST EPISODE
 * File: netlify/functions/latest-episode.js
 *
 * Returns the newest podcast episode as small JSON for the website's players, so no page needs to
 * mention the podcast feed address. It reads the feed function in the same project and never changes it.
 */
const feed = require('./podcast-feed.js');

function pick(block, tag) {
  const m = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>').exec(block);
  return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';
}
function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
}

exports.handler = async function (event) {
  try {
    const res = await feed.handler(event || {});
    const xml = String(res && res.body || '');
    const item = /<item>([\s\S]*?)<\/item>/.exec(xml);
    if (!item) return { statusCode: 404, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'no episodes' }) };
    const block = item[1];
    const enc = /<enclosure[^>]*url="([^"]+)"/.exec(block);
    const dur = pick(block, 'itunes:duration');
    const out = {
      title: decode(pick(block, 'title')),
      link: pick(block, 'link'),
      date: pick(block, 'pubDate'),
      url: enc ? decode(enc[1]) : '',
      duration: /^0+:0+$/.test(dur) ? '' : dur
    };
    return { statusCode: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' }, body: JSON.stringify(out) };
  } catch (e) {
    return { statusCode: 502, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: 'unavailable' }) };
  }
};
