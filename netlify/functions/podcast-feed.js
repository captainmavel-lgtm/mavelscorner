/**
 * MAVEL'S CORNER — PODCAST RSS FEED
 * File: netlify/functions/podcast-feed.js
 */

const https  = require('https');
const crypto = require('crypto');

const METADATA_FILE_NAME = 'podcast-metadata.json';

const factsCache = new Map();
const FACTS_TTL_MS = 60 * 60 * 1000;
let factsCheckedAt = 0;

function audioUrlFor(base, slug) {
  const safe = slug.replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').substring(0, 80);
  return base + '/blog-' + safe + '--en-ca-claraneural.mp3';
}

exports.handler = async function (event) {
  const SITE_URL  = (process.env.SITE_URL      || 'https://mavelscorner.blog').replace(/\/$/, '');
  const R2_PUBLIC = (process.env.R2_PUBLIC_URL  || '').replace(/\/$/, '');

  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;

  const podcast = {
    title:       "Mavel's Corner",
    description: "A faith-based podcast for young adults and millennials exploring faith, hope and the beauty of second chances with God. New episodes with every post from mavelscorner.blog",
    link:        SITE_URL,
    language:    'en',
    author:      'Emmanuel Avleshie',
    email:       'mavelscorner@outlook.com',
    category:    'Religion &amp; Spirituality',
    subcategory: 'Christianity',
    image:       R2_PUBLIC + '/podcast-cover.png',
    explicit:    'false',
    copyright:   `\u00a9 ${new Date().getFullYear()} Mavel's Corner. All rights reserved.`
  };

  /* ── FETCH POSTS ── */
  let posts = [];
  try {
    posts = await fetchJSON(SITE_URL + '/posts.json');
  } catch (e) {
    posts = [];
  }

  /* ── LOAD AUDIO METADATA FROM R2 ── */
  let audioMeta = {};
  try {
    const metaBuffer = await getR2File(
      R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
      R2_BUCKET_NAME, METADATA_FILE_NAME
    );
    if (metaBuffer) audioMeta = JSON.parse(metaBuffer.toString('utf8'));
  } catch (e) {
    audioMeta = {};
  }

  /* ── MEASURE THE REAL FILES ──
     The size and length stored in R2's podcast-metadata.json are not
     reliable (some episodes were regenerated afterwards, others never had a
     duration), so the files themselves are the source of truth. Results are
     kept in memory for an hour, so most requests make no calls at all, and a
     file is only re-read when its ETag changes. A value that cannot be
     measured falls back to the stored one if that looks real, and is left
     out otherwise, never guessed. */
  if (R2_PUBLIC && Date.now() - factsCheckedAt > FACTS_TTL_MS) {
    await Promise.all(posts.filter(p => p.slug).map(async (p) => {
      const url = audioUrlFor(R2_PUBLIC, p.slug);
      try {
        const head = await httpRequest(url, { method: 'HEAD' }, 4000);
        const size = parseInt(head.headers['content-length'], 10);
        const etag = head.headers['etag'] || '';
        if (head.status !== 200 || !(size > 0)) return;
        const known = factsCache.get(url);
        if (known && known.etag === etag && known.size === size) return;
        const duration = await probeDuration(url, size);
        factsCache.set(url, { etag, size, duration });
      } catch (e) { /* keep whatever is already known */ }
    }));
    factsCheckedAt = Date.now();
  }
  posts.filter(p => p.slug).forEach((p) => {
    const m = audioMeta[p.slug] || {};
    const f = factsCache.get(audioUrlFor(R2_PUBLIC, p.slug)) || {};
    audioMeta[p.slug] = {
      size:     f.size > 0 ? f.size : (m.size > 0 ? m.size : 0),
      duration: isRealDuration(f.duration) ? f.duration : (isRealDuration(m.duration) ? m.duration : null)
    };
  });

  /* ── BUILD RSS ITEMS ── */
  const items = posts
    .filter(p => p.slug)
    .map(p => {
      // Match actual R2 filenames: blog-{slug}--en-ca-claraneural.mp3
      const audioUrl = audioUrlFor(R2_PUBLIC, p.slug);
      const postUrl  = SITE_URL + '/blog/' + p.slug + '/';

      // Parse date safely — handles "12 September 2026" format from readableDate filter
      const pubDate = parsePubDate(p.date);

      const meta     = audioMeta[p.slug] || {};
      const fileSize = meta.size > 0 ? meta.size : 0;
      const durationTag = isRealDuration(meta.duration)
        ? `\n      <itunes:duration>${meta.duration}</itunes:duration>` : '';

      return `
    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <description>${escapeXml(p.excerpt || p.title)}</description>
      <pubDate>${pubDate}</pubDate>
      <enclosure url="${audioUrl}" length="${fileSize}" type="audio/mpeg"/>
      <itunes:title>${escapeXml(p.title)}</itunes:title>
      <itunes:author>Emmanuel Avleshie</itunes:author>
      <itunes:summary>${escapeXml(p.excerpt || p.title)}</itunes:summary>${durationTag}
      <itunes:explicit>false</itunes:explicit>
    </item>`;
    })
    .join('\n');

  /* ── BUILD RSS FEED ── */
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${podcast.title}</title>
    <link>${podcast.link}</link>
    <description>${podcast.description}</description>
    <language>${podcast.language}</language>
    <copyright>${podcast.copyright}</copyright>
    <managingEditor>${podcast.email} (${podcast.author})</managingEditor>
    <atom:link href="${SITE_URL}/.netlify/functions/podcast-feed" rel="self" type="application/rss+xml"/>
    <itunes:author>${podcast.author}</itunes:author>
    <itunes:owner>
      <itunes:name>${podcast.author}</itunes:name>
      <itunes:email>${podcast.email}</itunes:email>
    </itunes:owner>
    <itunes:category text="${podcast.category}">
      <itunes:category text="${podcast.subcategory}"/>
    </itunes:category>
    <itunes:image href="${podcast.image}"/>
    <itunes:explicit>${podcast.explicit}</itunes:explicit>
    <itunes:type>episodic</itunes:type>
    <image>
      <url>${podcast.image}</url>
      <title>${podcast.title}</title>
      <link>${podcast.link}</link>
    </image>
    ${items}
  </channel>
</rss>`;

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
    body: rss
  };
};

/* ════════════════════════════════════════════════
   PARSE PUB DATE
   Handles "12 September 2026" from readableDate filter
   and ISO dates like "2026-09-12"
════════════════════════════════════════════════ */
function parsePubDate(dateStr) {
  if (!dateStr) return new Date().toUTCString();

  // Already ISO format
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return new Date(dateStr).toUTCString();
  }

  // "12 September 2026" or "1 September 2026"
  const months = {
    January:1,February:2,March:3,April:4,May:5,June:6,
    July:7,August:8,September:9,October:10,November:11,December:12
  };
  const match = dateStr.match(/^(\d{1,2})\s+(\w+)\s+(\d{4})$/);
  if (match) {
    const day   = parseInt(match[1], 10);
    const month = months[match[2]];
    const year  = parseInt(match[3], 10);
    if (month) {
      return new Date(year, month - 1, day).toUTCString();
    }
  }

  // Fallback
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

/* ════════════════════════════════════════════════
   FETCH JSON
════════════════════════════════════════════════ */
function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? require('https') : require('http');
    lib.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
      });
    }).on('error', reject);
  });
}

function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/* ════════════════════════════════════════════════
   CLOUDFLARE R2 — AWS S3-COMPATIBLE API
════════════════════════════════════════════════ */
function hmac(key, data, encoding) {
  return crypto.createHmac('sha256', key).update(data).digest(encoding);
}
function hash(data, encoding) {
  return crypto.createHash('sha256').update(data).digest(encoding);
}
function signV4(method, url, headers, body, accessKeyId, secretKey, region, service, date) {
  const parsedUrl    = new URL(url);
  const dateStamp    = date.substring(0, 8);
  const signedHeaders    = Object.keys(headers).map(k => k.toLowerCase()).sort().join(';');
  const canonicalHeaders = Object.keys(headers).map(k => k.toLowerCase() + ':' + headers[k].trim()).sort().join('\n') + '\n';
  const payloadHash      = hash(body || '', 'hex');
  const canonicalRequest = [method, parsedUrl.pathname, parsedUrl.searchParams.toString(), canonicalHeaders, signedHeaders, payloadHash].join('\n');
  const credentialScope  = [dateStamp, region, service, 'aws4_request'].join('/');
  const stringToSign     = ['AWS4-HMAC-SHA256', date, credentialScope, hash(canonicalRequest, 'hex')].join('\n');
  const signingKey = hmac(hmac(hmac(hmac('AWS4' + secretKey, dateStamp), region), service), 'aws4_request');
  return `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${hmac(signingKey, stringToSign, 'hex')}`;
}
function r2Request(method, accountId, accessKeyId, secretKey, bucket, key, body, extraHeaders) {
  return new Promise((resolve, reject) => {
    const url     = `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;
    const now     = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '').substring(0, 15) + 'Z';
    const parsed  = new URL(url);
    const headers = { 'Host': parsed.hostname, 'x-amz-date': amzDate, 'x-amz-content-sha256': hash(body || '', 'hex'), ...extraHeaders };
    if (body) headers['Content-Length'] = Buffer.byteLength(body).toString();
    headers['Authorization'] = signV4(method, url, headers, body, accessKeyId, secretKey, 'auto', 's3', amzDate);
    const chunks = [];
    const req = https.request({ hostname: parsed.hostname, path: parsed.pathname, method, headers }, (res) => {
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
async function getR2File(accountId, accessKeyId, secretKey, bucket, key) {
  if (!accountId || !accessKeyId || !secretKey || !bucket) return null;
  const res = await r2Request('GET', accountId, accessKeyId, secretKey, bucket, key, null, {});
  if (res.status !== 200) return null;
  return res.body;
}


/* ════════════════════════════════════════════════
   AUDIO FACTS FOR EPISODES MISSING FROM THE METADATA
════════════════════════════════════════════════ */
function isRealDuration(d) {
  return typeof d === 'string' && /^\d+(:\d{2}){1,2}$/.test(d) && !/^0+(:0+)+$/.test(d);
}

function httpRequest(url, options, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, options, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}

/* Duration from the first MPEG frame header and the file size (the
   episodes are constant bit rate speech). Returns null if it cannot be read. */
async function probeDuration(url, size) {
  const part = await httpRequest(url, { method: 'GET', headers: { Range: 'bytes=0-65535' } }, 4000);
  const buf = part.body;
  let offset = 0;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    offset = 10 + (((buf[6] & 0x7f) << 21) | ((buf[7] & 0x7f) << 14) | ((buf[8] & 0x7f) << 7) | (buf[9] & 0x7f));
  }
  const bitrates = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
  for (let i = offset; i + 4 < buf.length; i++) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) continue;
    const version = (buf[i + 1] >> 3) & 3, layer = (buf[i + 1] >> 1) & 3, br = (buf[i + 2] >> 4) & 15;
    if (version !== 3 || layer !== 1 || br === 0 || br === 15) continue;   // MPEG-1 Layer III only
    const seconds = Math.round((size - i) / (bitrates[br] * 125));
    if (!(seconds > 0)) return null;
    const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), sec = seconds % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
                 : `${m}:${String(sec).padStart(2, '0')}`;
  }
  return null;
}
