import { useState } from 'react';
import { Sparkles, Loader2, Volume2, Square } from 'lucide-react';
import { api } from '../api/client';
import { useSpeech, getReadTime } from '../utils/speech';

export default function ArticleCard({ article, onOpenModal, variant = 'card' }) {
  const [bullets, setBullets] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const speech = useSpeech(`card-${article.id}`);

  const isHero = variant === 'hero';
  const readTime = getReadTime(article);

  const handleSummarize = async (e) => {
    e.stopPropagation();
    if (bullets) {
      if (expanded && speech.isSpeaking) speech.stop();
      setExpanded((prev) => !prev);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/summarize', article);
      setBullets(data.bullets);
      setExpanded(true);
    } catch (err) {
      console.error('Summary error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleListen = (e) => {
    e.stopPropagation();
    if (!bullets) return;
    const spokenText = `${article.title}. Summary: ${bullets.join(' ')}`;
    speech.toggle(spokenText);
  };

  return (
    <article
      className={`${isHero ? 'hero-card' : 'card'} ${expanded ? 'card-expanded' : ''}`}
      onClick={() => onOpenModal(article)}
    >
      <div className={isHero ? 'hero-media' : 'card-media'}>
        <img
          src={article.imageUrl}
          alt={article.title}
          className={isHero ? 'hero-thumb' : 'card-thumb'}
          onError={(e) => (e.target.src = 'https://placehold.co/600x400?text=News')}
        />
      </div>

      <div className={isHero ? 'hero-body' : 'card-body'}>
        <div className="card-meta">
          <div className="meta-left">
            {isHero && <span className="lead-badge">Lead Story</span>}
            <span className="source-tag">{article.source}</span>
          </div>
          <span className="timestamp">
            {new Date(article.publishedAt).toLocaleDateString()}
            <span className="dot">·</span>
            <span className="read-time">{readTime} min read</span>
          </span>
        </div>

        {article.matchReason && (
          <div className="match-reason">{article.matchReason}</div>
        )}

        <h2 className={isHero ? 'hero-title' : 'card-title'}>{article.title}</h2>

        {expanded && bullets ? (
          <ul className="summary-bullets">
            {bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        ) : (
          <p className={isHero ? 'hero-excerpt' : 'card-excerpt'}>
            {article.description}
          </p>
        )}

        <div className="card-actions">
          <button className="summarize-btn" onClick={handleSummarize} disabled={loading}>
            {loading ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
            {loading ? 'Summarizing...' : expanded ? 'Show Original' : 'Summarize'}
          </button>

          {expanded && bullets && speech.supported && (
            <button
              className={`audio-btn ${speech.isSpeaking ? 'speaking' : ''}`}
              onClick={handleListen}
            >
              {speech.isSpeaking ? <Square size={13} /> : <Volume2 size={14} />}
              {speech.isSpeaking ? 'Stop Audio' : 'Listen'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
