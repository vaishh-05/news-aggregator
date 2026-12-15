const express = require('express');
const router = express.Router();
const UserArticle = require('../models/UserArticle');
const { fetchAggregatedNews } = require('../services/newsAggregator');
const { simulateAISummary } = require('../services/summarizer');
const { buildUserProfile, rankArticlesForUser } = require('../services/personalizer');

const getUserId = (req) => req.headers['x-user-id'] || 'guest-user';

// 1. Aggregated & paginated feed (supports 'For You' smart personalization)
router.get('/news', async (req, res) => {
  try {
    const { category = 'All', page = 1, limit = 10 } = req.query;
    const pageNum = Number(page);
    const limitNum = Number(limit);

    if (category === 'For You') {
      const userId = getUserId(req);
      const userArticles = await UserArticle.find({ userId });
      const profile = buildUserProfile(userArticles);

      const categoriesToFetch = ['All'];
      if (profile.topCategories[0]) {
        categoriesToFetch.push(profile.topCategories[0]);
      }

      const batches = await Promise.all(
        categoriesToFetch.map((cat) =>
          fetchAggregatedNews({ category: cat, page: pageNum, limit: limitNum })
        )
      );

      const seen = new Set();
      const merged = batches
        .flat()
        .filter((item) => item.url && !seen.has(item.url) && seen.add(item.url));

      const ranked = rankArticlesForUser(merged, profile).slice(0, limitNum);
      return res.json({
        articles: ranked,
        hasMore: ranked.length > 0,
        hasPersonalization: profile.pulse.totalHistory + profile.pulse.totalBookmarks > 0,
      });
    }

    const articles = await fetchAggregatedNews({
      category,
      page: pageNum,
      limit: limitNum,
    });
    res.json({ articles, hasMore: articles.length > 0 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load news feed' });
  }
});

// 2. Summarization Engine (3-bullet summary)
router.post('/summarize', async (req, res) => {
  try {
    const { id, title, description, content } = req.body;
    const bullets = await simulateAISummary({ id, title, description, content });
    res.json({ bullets });
  } catch (err) {
    res.status(500).json({ error: 'Summarization failed' });
  }
});

// 3. Get Bookmarks or History (?type=bookmark|history) + Reading Pulse
router.get('/library', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { type } = req.query;
    const allUserItems = await UserArticle.find({ userId }).sort({ updatedAt: -1 });
    const items = type ? allUserItems.filter((i) => i.type === type) : allUserItems;
    const { pulse } = buildUserProfile(allUserItems);
    res.json({ items, pulse });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch saved items' });
  }
});

// 4. Dedicated Reading Pulse endpoint
router.get('/pulse', async (req, res) => {
  try {
    const userId = getUserId(req);
    const allUserItems = await UserArticle.find({ userId });
    const { pulse } = buildUserProfile(allUserItems);
    res.json({ pulse });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute reading pulse' });
  }
});

// 5. Add to Bookmark or History
router.post('/library', async (req, res) => {
  try {
    const userId = getUserId(req);
    const { article, type } = req.body;
    const saved = await UserArticle.findOneAndUpdate(
      { userId, articleId: article.id, type },
      { userId, articleId: article.id, type, article },
      { upsert: true, returnDocument: 'after' }
    );
    res.json({ saved });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save item' });
  }
});

// 6. Remove Bookmark
router.delete('/library/:articleId', async (req, res) => {
  try {
    const userId = getUserId(req);
    await UserArticle.deleteOne({
      userId,
      articleId: req.params.articleId,
      type: req.query.type || 'bookmark',
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

module.exports = router;
