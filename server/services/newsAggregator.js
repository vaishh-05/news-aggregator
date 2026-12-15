const axios = require('axios');
const crypto = require('crypto');

const CATEGORY_MAP = {
  All: { newsapi: 'general', gnews: 'general' },
  Tech: { newsapi: 'technology', gnews: 'technology' },
  Finance: { newsapi: 'business', gnews: 'business' },
  Global: { newsapi: 'general', gnews: 'world' },
  Sports: { newsapi: 'sports', gnews: 'sports' },
};

const FEED_CACHE_TTL_MS = 2 * 60 * 1000;
const feedCache = new Map();

const makeId = (url) =>
  crypto.createHash('md5').update(url || Math.random().toString()).digest('hex');

function estimateReadTime(title = '', description = '', content = '') {
  const extraCharsMatch = String(content).match(/\[\+(\d+)\s*chars\]/i);
  const extraChars = extraCharsMatch ? Number(extraCharsMatch[1]) : 0;
  const baseText = `${title} ${description} ${content}`.replace(/\[\+\d+\s*chars\]/gi, '');
  const baseWords = baseText.trim().split(/\s+/).filter(Boolean).length;
  const estimatedWords = baseWords + Math.round(extraChars / 5);
  return Math.max(1, Math.min(15, Math.ceil(estimatedWords / 200)));
}

function buildArticle(raw, category, provider) {
  const title = raw.title || 'Untitled';
  const description = raw.description || '';
  const content =
    raw.content || description || 'Full content unavailable. Visit source for details.';
  const imageUrl =
    provider === 'newsapi'
      ? raw.urlToImage || 'https://placehold.co/600x400?text=News'
      : raw.image || 'https://placehold.co/600x400?text=News';

  return {
    id: makeId(raw.url),
    title,
    description,
    content,
    url: raw.url,
    imageUrl,
    source: raw.source?.name || (provider === 'newsapi' ? 'NewsAPI' : 'GNews'),
    publishedAt: raw.publishedAt || new Date().toISOString(),
    category,
    provider,
    readTimeMin: estimateReadTime(title, description, content),
  };
}

async function fetchAggregatedNews({ category = 'All', page = 1, limit = 10 }) {
  const cacheKey = `${category}:${page}:${limit}`;
  const cached = feedCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < FEED_CACHE_TTL_MS) {
    return cached.articles;
  }

  const mapped = CATEGORY_MAP[category] || CATEGORY_MAP.All;
  const results = [];
  const requests = [];

  if (process.env.NEWSAPI_KEY) {
    requests.push(
      axios
        .get('https://newsapi.org/v2/top-headlines', {
          params: {
            country: 'us',
            category: mapped.newsapi,
            page,
            pageSize: Math.ceil(limit / 2),
            apiKey: process.env.NEWSAPI_KEY,
          },
        })
        .then((res) =>
          results.push(
            ...(res.data.articles || []).map((a) => buildArticle(a, category, 'newsapi'))
          )
        )
        .catch((err) => console.warn('NewsAPI skipped:', err.message))
    );
  }

  if (process.env.GNEWS_API_KEY) {
    requests.push(
      axios
        .get('https://gnews.io/api/v4/top-headlines', {
          params: {
            lang: 'en',
            category: mapped.gnews,
            page,
            max: Math.ceil(limit / 2),
            apikey: process.env.GNEWS_API_KEY,
          },
        })
        .then((res) =>
          results.push(
            ...(res.data.articles || []).map((a) => buildArticle(a, category, 'gnews'))
          )
        )
        .catch((err) => console.warn('GNews skipped:', err.message))
    );
  }

  await Promise.all(requests);

  // Deduplicate by URL and sort newest-first
  const seen = new Set();
  const articles = results
    .filter((item) => item.url && !seen.has(item.url) && seen.add(item.url))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

  if (articles.length > 0) {
    feedCache.set(cacheKey, { ts: Date.now(), articles });
  }

  return articles;
}

module.exports = { fetchAggregatedNews };
