const CATEGORIES = ['For You', 'All', 'Tech', 'Finance', 'Global', 'Sports'];

export default function CategoryBar({ active, onSelect, viewMode, onViewMode }) {
  return (
    <header className="sticky-bar">
      <div className="bar-inner">
        <h1 className="brand">PulseFeed</h1>
        <nav className="tabs" aria-label="News categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`tab ${viewMode === 'feed' && active === cat ? 'active' : ''}`}
              onClick={() => {
                onViewMode('feed');
                onSelect(cat);
              }}
            >
              {cat}
            </button>
          ))}
        </nav>
        <div className="library-tabs">
          <button
            className={`tab ${viewMode === 'bookmark' ? 'active' : ''}`}
            onClick={() => onViewMode('bookmark')}
          >
            Bookmarks
          </button>
          <button
            className={`tab ${viewMode === 'history' ? 'active' : ''}`}
            onClick={() => onViewMode('history')}
          >
            History
          </button>
        </div>
      </div>
    </header>
  );
}
