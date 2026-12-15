const mongoose = require('mongoose');

const UserArticleSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    articleId: { type: String, required: true },
    type: { type: String, enum: ['bookmark', 'history'], required: true },
    article: {
      id: String,
      title: String,
      description: String,
      content: String,
      url: String,
      imageUrl: String,
      source: String,
      publishedAt: String,
      category: String,
      provider: String,
      readTimeMin: Number,
    },
  },
  { timestamps: true }
);

// Prevent duplicate bookmarks or duplicate history entries per user
UserArticleSchema.index({ userId: 1, articleId: 1, type: 1 }, { unique: true });

module.exports = mongoose.model('UserArticle', UserArticleSchema);