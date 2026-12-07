/**
 * Irish Fishing Hub - Live UK & Ireland Fishing News Aggregator
 * Vercel Serverless Function: GET /api/news
 *
 * Automatically pulls latest headlines from official Irish & UK angling sources
 * (Inland Fisheries Ireland, Fishing in Ireland, IFSA, NCFFI, Angling Trust,
 * Sea Angler, Total Fishing, Trout & Salmon) with 5-minute edge caching and
 * cache-bypass support when ?fresh=1 is requested.
 */

const NEWS_SOURCES = [
  {
    id: 'fishing-in-ireland',
    name: 'Fishing in Ireland (IFI)',
    shortName: 'Fishing in Ireland',
    region: 'IE',
    homepage: 'https://fishinginireland.info/news/',
    url: 'https://fishinginireland.info/feed/',
    fallbackUrl: 'https://news.google.com/rss/search?q=site:fishinginireland.info+when:60d&hl=en-IE&gl=IE&ceid=IE:en',
    maxItems: 12
  },
  {
    id: 'ifi-corporate',
    name: 'Inland Fisheries Ireland',
    shortName: 'IFI Official',
    region: 'IE',
    homepage: 'https://www.fisheriesireland.ie/news',
    url: 'https://news.google.com/rss/search?q=site:fisheriesireland.ie+when:180d&hl=en-IE&gl=IE&ceid=IE:en',
    maxItems: 10
  },
  {
    id: 'irish-angling-news',
    name: 'Irish Angling News',
    shortName: 'Ireland Headlines',
    region: 'IE',
    homepage: 'https://news.google.com/',
    url: 'https://news.google.com/rss/search?q=(%22Inland+Fisheries+Ireland%22+OR+%22Irish+angling%22+OR+%22fishing+in+Ireland%22)+when:30d&hl=en-IE&gl=IE&ceid=IE:en',
    maxItems: 8
  },
  {
    id: 'ncffi-ireland',
    name: 'NCFFI Coarse Angling Ireland',
    shortName: 'NCFFI Ireland',
    region: 'IE',
    homepage: 'https://www.ncffi.ie/',
    url: 'https://www.ncffi.ie/feed/',
    maxItems: 8
  },
  {
    id: 'ifsa-ireland',
    name: 'Irish Federation of Sea Anglers',
    shortName: 'IFSA Ireland',
    region: 'IE',
    homepage: 'https://www.ifsa.ie/',
    url: 'https://www.ifsa.ie/feed/',
    maxItems: 6
  },
  {
    id: 'angling-trust-uk',
    name: 'Angling Trust (UK)',
    shortName: 'Angling Trust',
    region: 'UK',
    homepage: 'https://anglingtrust.net/news-blogs/',
    url: 'https://anglingtrust.net/feed/',
    maxItems: 10
  },
  {
    id: 'sea-angler-uk',
    name: 'Sea Angler (UK)',
    shortName: 'Sea Angler',
    region: 'UK',
    homepage: 'https://www.seaangler.co.uk/',
    url: 'https://www.seaangler.co.uk/feed/',
    maxItems: 10
  },
  {
    id: 'total-fishing-uk',
    name: 'Total Fishing (UK)',
    shortName: 'Total Fishing',
    region: 'UK',
    homepage: 'https://www.total-fishing.com/',
    url: 'https://www.total-fishing.com/feed/',
    maxItems: 8
  },
  {
    id: 'trout-and-salmon-uk',
    name: 'Trout & Salmon (UK)',
    shortName: 'Trout & Salmon',
    region: 'UK',
    homepage: 'https://www.troutandsalmon.com/',
    url: 'https://www.troutandsalmon.com/feed/',
    fallbackUrl: 'https://news.google.com/rss/search?q=site:troutandsalmon.com+when:60d&hl=en-GB&gl=GB&ceid=GB:en',
    maxItems: 6
  }
];

const JUNK_TITLE_RE = /^(privacy policy|cookie policy|terms( and conditions)?|about us|contact( us)?|untitled|sitemap|accessibility)$/i;
const MAX_ARTICLE_AGE_MS = 180 * 24 * 60 * 60 * 1000; // 180 days

function decodeXmlEntities(str) {
  if (!str) return '';
  return String(str)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&#039;/g, "'")
    .replace(/&#8217;|&#8216;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&#8212;|&ndash;|&mdash;/g, '–')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => {
      const n = parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : '';
    });
}

function stripHtml(html) {
  return decodeXmlEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

function extractImageUrl(block) {
  const patterns = [
    /<media:content[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i,
    /<img[^>]+src=["'](https?:\/\/[^"']+)["']/i
  ];
  for (const p of patterns) {
    const m = block.match(p);
    if (m && m[1] && /^https?:\/\//i.test(m[1]) && !m[1].includes('googleusercontent.com/proxy')) {
      return decodeXmlEntities(m[1]);
    }
  }
  return null;
}

function cleanHeadline(rawTitle) {
  let t = stripHtml(rawTitle);
  // Strip trailing " - Source Name" appended by Google News RSS
  t = t.replace(/\s+-\s+(Fishing in Ireland|Inland Fisheries Ireland|fisheriesireland\.ie|fishinginireland\.info|Angling Trust|Sea Angler|Total Fishing|Trout & Salmon|Trout and Salmon).*$/i, '').trim();
  return t;
}

function parseRssItems(xml, source) {
  const itemBlocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const parsed = [];
  const now = Date.now();

  for (const block of itemBlocks) {
    const rawTitle = extractTag(block, 'title');
    const title = cleanHeadline(rawTitle);
    const link = decodeXmlEntities(extractTag(block, 'link')).trim();
    const pubDateRaw = extractTag(block, 'pubDate') || extractTag(block, 'dc:date');
    const rawDesc = extractTag(block, 'description') || extractTag(block, 'content:encoded');

    if (!title || !link || !/^https?:\/\//i.test(link)) continue;
    if (JUNK_TITLE_RE.test(title)) continue;

    let timestamp = Date.parse(pubDateRaw);
    if (Number.isNaN(timestamp)) timestamp = now;
    // Clamp future-dated feed typos to now so one bad feed doesn't pin forever
    if (timestamp > now + 24 * 60 * 60 * 1000) timestamp = now;

    let summary = stripHtml(rawDesc);
    if (summary.toLowerCase().startsWith(title.toLowerCase())) {
      summary = summary.slice(title.length).replace(/^[\s\-–|:]+/, '').trim();
      summary = summary.replace(/^(Fishing in Ireland|Inland Fisheries Ireland)\s*/i, '').trim();
    }
    if (summary.length > 220) {
      summary = summary.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    }

    const image = extractImageUrl(block);

    parsed.push({
      id: `${source.id}_${Buffer.from(link).toString('base64').slice(0, 16)}`,
      title,
      link,
      summary: summary || `Read the latest update from ${source.name}.`,
      image,
      publishedAt: new Date(timestamp).toISOString(),
      timestamp,
      sourceId: source.id,
      sourceName: source.name,
      sourceShort: source.shortName,
      sourceHomepage: source.homepage,
      region: source.region
    });
  }

  // Sort newest FIRST before applying maxItems (critical for Google News RSS which sorts by relevance)
  parsed.sort((a, b) => b.timestamp - a.timestamp);

  // Prefer recent articles (last 180 days), falling back to newest available if a federation posts rarely
  const recent = parsed.filter(item => (now - item.timestamp) <= MAX_ARTICLE_AGE_MS);
  const selected = recent.length >= 2 ? recent : parsed;

  return selected.slice(0, source.maxItems || 10);
}

async function fetchXml(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      'Accept-Language': 'en-IE,en-GB;q=0.9,en;q=0.8'
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.text();
}

async function fetchSourceFeed(source) {
  try {
    const xml = await fetchXml(source.url);
    const items = parseRssItems(xml, source);
    if (items.length > 0 || !source.fallbackUrl) {
      return items;
    }
  } catch (primaryErr) {
    if (!source.fallbackUrl) throw primaryErr;
  }
  const fallbackXml = await fetchXml(source.fallbackUrl);
  return parseRssItems(fallbackXml, source);
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  const isForceFresh = Boolean(
    (req.query && (req.query.fresh || req.query.t)) ||
    (req.url && /[?&](fresh|t)=/i.test(req.url))
  );

  if (isForceFresh) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('CDN-Cache-Control', 'no-store');
  } else {
    // Browser always checks edge; Vercel Edge auto-refreshes every 5 minutes
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  }

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const results = await Promise.allSettled(NEWS_SOURCES.map(src => fetchSourceFeed(src)));

  const allArticles = [];
  const sourceStats = [];
  const seenKeys = new Set();

  results.forEach((result, idx) => {
    const src = NEWS_SOURCES[idx];
    if (result.status === 'fulfilled') {
      let added = 0;
      for (const art of result.value) {
        const dedupeKey = art.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 60);
        if (!dedupeKey || seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);
        allArticles.push(art);
        added++;
      }
      sourceStats.push({
        id: src.id,
        name: src.name,
        shortName: src.shortName,
        region: src.region,
        homepage: src.homepage,
        count: added,
        ok: added > 0
      });
    } else {
      sourceStats.push({
        id: src.id,
        name: src.name,
        shortName: src.shortName,
        region: src.region,
        homepage: src.homepage,
        count: 0,
        ok: false
      });
    }
  });

  allArticles.sort((a, b) => b.timestamp - a.timestamp);

  return res.status(200).json({
    updatedAt: new Date().toISOString(),
    total: allArticles.length,
    sources: sourceStats,
    articles: allArticles.slice(0, 75)
  });
};
