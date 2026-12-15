const summaryCache = new Map();

async function simulateAISummary({ id, title, description, content }) {
  if (id && summaryCache.has(id)) {
    return summaryCache.get(id);
  }

  // Simulate AI inference latency (800ms)
  await new Promise((resolve) => setTimeout(resolve, 800));

  const rawText = `${description || ''} ${content || ''}`
    .replace(/\[\+\d+ chars\]/g, '')
    .trim();

  // Split into meaningful sentences
  const sentences = rawText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);

  const bullets = [];

  if (sentences.length >= 3) {
    bullets.push(sentences[0], sentences[1], sentences[2]);
  } else {
    bullets.push(
      `Core Headline: ${title || 'Developing story covered by multiple outlets.'}`,
      sentences[0] || 'Key details highlight ongoing developments and stakeholder impact.',
      sentences[1] || 'Click "Read Full Story" in Reading Mode for complete context and source reporting.'
    );
  }

  if (id) summaryCache.set(id, bullets);
  return bullets;
}

module.exports = { simulateAISummary };