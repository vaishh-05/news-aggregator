import { useEffect, useRef, useState } from 'react';
import { api } from './api/client';
import CategoryBar from './components/CategoryBar';
import ArticleCard from './components/ArticleCard';
import ReaderModal from './components/ReaderModal';
import ReadingPulse from './components/ReadingPulse';
import './App.css';

export default function App() {
  const [feedQuery, setFeedQuery] = useState({ category: 'All', page: 1 });
  const [viewMode, setViewMode] = useState('feed'); // 'feed' | 'bookmark' | 'history'
  const [articles, setArticles] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [hasPersonalization, setHasPersonalization] = useState(true);
  const [loading, setLoading] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [bookmarkIds, setBookmarkIds] = useState(new Set());
  const [pulse, setPulse] = useState(null);

  const sentinelRef = useRef(null);

  // Load saved bookmark IDs on mount
  useEffect(() => {
    api
      .get('/library?type=bookmark')
      .then(({ data }) => {
        setBookmarkIds(new Set(data.items.map((i) => i.articleId)));
        if (data.pulse) setPulse(data.pulse);
      })
      .catch((err) => console.error('Initial library load failed:', err));
  }, []);

  // Fetch feed or library view
  useEffect(() => {
    let ignore = false;

    async function load() {
      setLoading(true);
      try {
        if (viewMode !== 'feed') {
          const { data } = await api.get(`/library?type=${viewMode}`);
          if (ignore) return;
          setArticles(data.items.map((i) => i.article));
          setPulse(data.pulse || null);
          setHasMore(false);
          return;
        }

        const { data } = await api.get('/news', {
          params: { category: feedQuery.category, page: feedQuery.page, limit: 10 },
        });
        if (ignore) return;

        if (typeof data.hasPersonalization === 'boolean') {
          setHasPersonalization(data.hasPersonalization);
        } else {
          setHasPersonalization(true);
        }

        setArticles((prev) => {
          if (feedQuery.page === 1) return data.articles;
          const existing = new Set(prev.map((a) => a.id));
          const fresh = data.articles.filter((a) => !existing.has(a.id));
          return [...prev, ...fresh];
        });
        setHasMore(data.hasMore);
      } catch (err) {
        if (!ignore) console.error('Load error:', err);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [feedQuery, viewMode]);

  // Infinite Scroll Observer
  useEffect(() => {
    if (viewMode !== 'feed' || !sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          setFeedQuery((q) => ({ ...q, page: q.page + 1 }));
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, loading, viewMode]);

  const handleSelectCategory = (cat) => {
    setArticles([]);
    setHasMore(true);
    setFeedQuery({ category: cat, page: 1 });
  };

  const handleOpenArticle = (article) => {
    setSelectedArticle(article);
    // Automatically log clicked article to MongoDB reading history
    api
      .post('/library', { article, type: 'history' })
      .catch((err) => console.error('Auto-history save failed:', err));
  };

  const handleBookmark = async (article) => {
    if (bookmarkIds.has(article.id)) {
      await api.delete(`/library/${article.id}?type=bookmark`);
      setBookmarkIds((prev) => {
        const next = new Set(prev);
        next.delete(article.id);
        return next;
      });
      if (viewMode === 'bookmark') {
        setArticles((prev) => prev.filter((a) => a.id !== article.id));
      }
    } else {
      await api.post('/library', { article, type: 'bookmark' });
      setBookmarkIds((prev) => new Set(prev).add(article.id));
    }
  };

  const leadArticle = viewMode === 'feed' && articles.length > 0 ? articles[0] : null;
  const gridArticles = viewMode === 'feed' ? articles.slice(1) : articles;

  return (
    <div className="app">
      <CategoryBar
        active={feedQuery.category}
        onSelect={handleSelectCategory}
        viewMode={viewMode}
        onViewMode={setViewMode}
      />

      <main className="page-container">
        {viewMode === 'feed' && feedQuery.category === 'For You' && !hasPersonalization && !loading && (
          <div className="personalize-hint">
            Read or bookmark a few stories to tune your <strong>For You</strong> feed.
          </div>
        )}

        {viewMode !== 'feed' && <ReadingPulse pulse={pulse} />}

        {leadArticle && (
          <ArticleCard
            key={`hero-${leadArticle.id}`}
            article={leadArticle}
            variant="hero"
            onOpenModal={handleOpenArticle}
          />
        )}

        <section className="feed-grid">
          {gridArticles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onOpenModal={handleOpenArticle}
            />
          ))}
        </section>

        {loading && <p className="status-text">Loading stories...</p>}

        {!loading && articles.length === 0 && (
          <p className="status-text">
            {viewMode === 'bookmark'
              ? 'No bookmarked stories yet. Open any article to save it.'
              : viewMode === 'history'
              ? 'No reading history yet. Click any article to start reading.'
              : 'No stories available right now.'}
          </p>
        )}

        {viewMode === 'feed' && <div ref={sentinelRef} style={{ height: 40 }} />}
      </main>

      <ReaderModal
        article={selectedArticle}
        isBookmarked={Boolean(selectedArticle && bookmarkIds.has(selectedArticle.id))}
        onClose={() => setSelectedArticle(null)}
        onBookmark={handleBookmark}
      />
    </div>
  );
}
