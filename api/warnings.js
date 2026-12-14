/**
 * Irish Fishing Hub - Live Met Eireann Weather Warnings Feed
 * Vercel Serverless Function: GET /api/warnings
 *
 * Proxies Met Eireann's official Open Data JSON warning feed
 * (https://www.met.ie/Open_Data/json/warning_IRELAND.json), filters out
 * expired alerts, sorts by severity (Red > Orange > Yellow), and caches
 * at the edge for 5 minutes.
 */

const WARNINGS_URL = 'https://www.met.ie/Open_Data/json/warning_IRELAND.json';

const LEVEL_RANK = {
  red: 3,
  orange: 2,
  yellow: 1
};

function normalizeLevel(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('red')) return 'red';
  if (s.includes('orange')) return 'orange';
  return 'yellow';
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const upstream = await fetch(WARNINGS_URL, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'IrishFishingHub/4.5 (+https://irishfishinghub.com)',
        'Accept': 'application/json'
      }
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      throw new Error(`Met Eireann responded HTTP ${upstream.status}`);
    }

    const rawList = await upstream.json();
    const now = Date.now();
    const items = Array.isArray(rawList) ? rawList : [];

    const active = items
      .filter((w) => {
        if (!w || typeof w !== 'object') return false;
        const expStr = w.expiry || w.expires;
        if (!expStr) return true;
        const expTs = Date.parse(expStr);
        return Number.isNaN(expTs) || expTs > now;
      })
      .map((w) => {
        const level = normalizeLevel(w.level || w.severity);
        return {
          id: w.id || w.capId || `${level}_${w.headline || 'alert'}`,
          level,
          type: String(w.type || 'Weather').trim(),
          headline: String(w.headline || `Status ${level.charAt(0).toUpperCase() + level.slice(1)} Warning`).trim(),
          description: String(w.description || '').trim(),
          onset: w.onset || w.issued || null,
          expiry: w.expiry || w.expires || null,
          regions: Array.isArray(w.regions) ? w.regions.map(String) : []
        };
      })
      .sort((a, b) => (LEVEL_RANK[b.level] || 0) - (LEVEL_RANK[a.level] || 0));

    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      ok: true,
      source: 'Met Éireann',
      count: active.length,
      warnings: active,
      fetchedAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn('[warnings] Met Eireann fetch failed:', err.message);
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(200).json({
      ok: false,
      source: 'Met Éireann',
      count: 0,
      warnings: [],
      error: err.message || 'Warnings feed temporarily unavailable'
    });
  }
};
