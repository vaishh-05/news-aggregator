const SEGMENT_COLORS = ['#161513', '#b93815', '#57534e', '#a89f91', '#78716c'];

export default function ReadingPulse({ pulse }) {
  if (!pulse) return null;

  const { totalHistory, totalBookmarks, breakdown = [], topKeywords = [] } = pulse;

  return (
    <section className="pulse-panel" aria-label="Your Reading Pulse">
      <div className="pulse-header">
        <div>
          <span className="pulse-kicker">Your Reading Pulse</span>
          <p className="pulse-stats">
            <strong>{totalHistory}</strong> {totalHistory === 1 ? 'story' : 'stories'} read
            <span className="dot">·</span>
            <strong>{totalBookmarks}</strong> saved
          </p>
        </div>

        {topKeywords.length > 0 && (
          <div className="pulse-topics">
            <span className="pulse-topics-label">Frequent topics:</span>
            {topKeywords.slice(0, 4).map((kw) => (
              <span key={kw} className="pulse-topic">
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {breakdown.length > 0 && (
        <>
          <div className="pulse-bar" role="img" aria-label="Category reading breakdown">
            {breakdown.map((item, idx) => (
              <div
                key={item.category}
                className="pulse-segment"
                style={{
                  width: `${Math.max(item.percent, 6)}%`,
                  background: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                }}
                title={`${item.category}: ${item.percent}%`}
              />
            ))}
          </div>

          <div className="pulse-legend">
            {breakdown.map((item, idx) => (
              <span key={item.category} className="pulse-legend-item">
                <i
                  className="pulse-swatch"
                  style={{ background: SEGMENT_COLORS[idx % SEGMENT_COLORS.length] }}
                />
                {item.category} {item.percent}%
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
