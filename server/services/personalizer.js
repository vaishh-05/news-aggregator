const STOPWORDS = new Set([
  'about', 'after', 'again', 'against', 'almost', 'alone', 'along', 'already',
  'also', 'although', 'always', 'among', 'another', 'around', 'because', 'before',
  'being', 'below', 'between', 'beyond', 'could', 'doing', 'during', 'either',
  'every', 'first', 'found', 'further', 'going', 'great', 'having', 'however',
  'inside', 'into', 'itself', 'just', 'large', 'later', 'latest', 'least',
  'like', 'likely', 'makes', 'making', 'many', 'might', 'more', 'most', 'much',
  'must', 'never', 'news', 'next', 'other', 'others', 'over', 'people', 'perhaps',
  'place', 'point', 'report', 'reports', 'said', 'says', 'same', 'several',
  'should', 'since', 'small', 'some', 'something', 'still', 'story', 'such',
  'take', 'than', 'that', 'their', 'them', 'then', 'there', 'these', 'they',
  'thing', 'think', 'this', 'those', 'though', 'three', 'through', 'today',
  'under', 'until', 'using', 'very', 'want', 'week', 'well', 'were', 'what',
  'when', 'where', 'which', 'while', 'will', 'with', 'within', 'without', 'world',
  'would', 'year', 'years', 'your',
]);

function extractKeywords(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function buildUserProfile(userArticles = []) {
  const categoryCounts = new Map();
  const categoryWeights = new Map();
  const keywordWeights = new Map();

  let totalBookmarks = 0;
  let totalHistory = 0;

  for (const record of userArticles) {
    const isBookmark = record.type === 'bookmark';
    if (isBookmark) totalBookmarks += 1;
    else totalHistory += 1;

    const weight = isBookmark ? 2 : 1;
    const art = record.article || {};
    const cat = art.category && art.category !== 'For You' ? art.category : 'All';

    if (cat !== 'All') {
      categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
      categoryWeights.set(cat, (categoryWeights.get(cat) || 0) + weight);
    } else {
      categoryCounts.set('General', (categoryCounts.get('General') || 0) + 1);
    }

    const words = new Set(extractKeywords(`${art.title || ''} ${art.description || ''}`));
    for (const word of words) {
      keywordWeights.set(word, (keywordWeights.get(word) || 0) + weight);
    }
  }

  const totalCategoryReads = Array.from(categoryCounts.values()).reduce((a, b) => a + b, 0);
  const breakdown = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category, count]) => ({
      category,
      count,
      percent: totalCategoryReads > 0 ? Math.round((count / totalCategoryReads) * 100) : 0,
    }));

  const topCategories = Array.from(categoryWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat);

  const topKeywords = Array.from(keywordWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);

  return {
    categoryWeights,
    keywordWeights,
    topCategories,
    pulse: {
      totalHistory,
      totalBookmarks,
      breakdown,
      topKeywords,
    },
  };
}

function formatKeyword(word) {
  return word.length <= 3 ? word.toUpperCase() : word[0].toUpperCase() + word.slice(1);
}

function rankArticlesForUser(articles, profile) {
  const hasSignals =
    profile.categoryWeights.size > 0 || profile.keywordWeights.size > 0;

  if (!hasSignals) {
    return articles.map((a) => ({ ...a, matchReason: null }));
  }

  return articles
    .map((article) => {
      const catScore = (profile.categoryWeights.get(article.category) || 0) * 3;
      const words = new Set(
        extractKeywords(`${article.title || ''} ${article.description || ''}`)
      );

      const matchedWords = [];
      let kwScore = 0;
      for (const word of words) {
        const w = profile.keywordWeights.get(word);
        if (w) {
          kwScore += w * 2;
          matchedWords.push({ word, weight: w });
        }
      }

      matchedWords.sort((a, b) => b.weight - a.weight);
      const topMatches = matchedWords.slice(0, 2).map((m) => formatKeyword(m.word));

      let matchReason = null;
      if (topMatches.length > 0) {
        matchReason = `Matches: ${topMatches.join(', ')}`;
      } else if (catScore > 0) {
        matchReason = `Based on your ${article.category} reads`;
      }

      return {
        ...article,
        _score: catScore + kwScore,
        matchReason,
      };
    })
    .sort((a, b) => {
      if (b._score !== a._score) return b._score - a._score;
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    })
    .map(({ _score, ...rest }) => rest);
}

module.exports = { buildUserProfile, rankArticlesForUser };
