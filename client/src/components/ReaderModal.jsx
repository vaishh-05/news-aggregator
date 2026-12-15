import { useEffect } from 'react';
import { Bookmark, ExternalLink, X, Volume2, Square } from 'lucide-react';
import { useSpeech, stopSpeech, getReadTime } from '../utils/speech';

export default function ReaderModal({
  article,
  isBookmarked,
  onClose,
  onBookmark,
}) {
  const speech = useSpeech(`modal-${article?.id || 'none'}`);

  useEffect(() => {
    return () => stopSpeech();
  }, [article?.id]);

  if (!article) return null;

  const readTime = getReadTime(article);
  const cleanBody = (article.content || '').replace(/\[\+\d+\s*chars\]/gi, '').trim();

  const handleClose = () => {
    speech.stop();
    onClose();
  };

  const handleListen = () => {
    speech.toggle(`${article.title}. ${cleanBody}`);
  };

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={handleClose} aria-label="Close reader">
          <X size={18} />
        </button>

        <div className="modal-meta">
          <span className="source-tag">{article.source}</span>
          <span>{new Date(article.publishedAt).toLocaleString()}</span>
          <span className="dot">·</span>
          <span>{readTime} min read</span>
        </div>

        <h2>{article.title}</h2>
        <img
          src={article.imageUrl}
          alt={article.title}
          className="modal-img"
          onError={(e) => (e.target.src = 'https://placehold.co/600x400?text=News')}
        />

        <p className="modal-body">{article.content}</p>

        <div className="modal-actions">
          <button
            className={isBookmarked ? 'btn-active' : ''}
            onClick={() => onBookmark(article)}
          >
            <Bookmark size={15} />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          {speech.supported && (
            <button
              className={speech.isSpeaking ? 'btn-active' : ''}
              onClick={handleListen}
            >
              {speech.isSpeaking ? <Square size={14} /> : <Volume2 size={15} />}
              {speech.isSpeaking ? 'Stop Audio' : 'Listen'}
            </button>
          )}

          <a href={article.url} target="_blank" rel="noreferrer" className="ext-link">
            <ExternalLink size={15} /> Read Original
          </a>
        </div>
      </div>
    </div>
  );
}
