// ─── RAG Utilities (Embeddings + Retrieval) ─────────────────────────────
const EMBED_MODEL = "gemini-embedding-001";

// In-memory vector store: sessionId -> { chunks: [{text, embedding}], topic }
const vectorStore = new Map();

// Chunk text into ~500 word pieces with 100 word overlap
function chunkText(text, chunkSize = 500, overlap = 100) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const words = cleaned.split(" ");
  if (words.length <= chunkSize) return [cleaned];
  const chunks = [];
  let i = 0;
  while (i < words.length) {
    const chunk = words.slice(i, i + chunkSize).join(" ");
    if (chunk.trim().length > 50) chunks.push(chunk);
    i += chunkSize - overlap;
  }
  return chunks;
}

// Get embedding for a single piece of text
async function getEmbedding(text, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: `models/${EMBED_MODEL}`,
      content: { parts: [{ text }] },
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.embedding.values;
}

// Batch embed multiple texts (parallel with concurrency limit)
async function embedBatch(texts, apiKey) {
  const results = [];
  const BATCH = 5; // 5 parallel requests at a time
  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH);
    const embeddings = await Promise.all(batch.map((t) => getEmbedding(t, apiKey)));
    results.push(...embeddings);
  }
  return results;
}

// Cosine similarity between two vectors
function cosineSim(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) + 1e-10);
}

// Retrieve top-K relevant chunks for a query
async function retrieveRelevant(sessionId, query, apiKey, topK = 3) {
  const session = vectorStore.get(sessionId);
  if (!session || !session.chunks.length) return [];
  const queryEmb = await getEmbedding(query, apiKey);
  const scored = session.chunks.map((c) => ({
    text: c.text,
    score: cosineSim(queryEmb, c.embedding),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.text);
}

// Store chunks with embeddings for a session
function storeSession(sessionId, chunks, embeddings, meta = {}) {
  vectorStore.set(sessionId, {
    chunks: chunks.map((text, i) => ({ text, embedding: embeddings[i] })),
    ...meta,
    createdAt: Date.now(),
  });
}

function getSession(sessionId) {
  return vectorStore.get(sessionId);
}

function clearOldSessions() {
  const ONE_HOUR = 60 * 60 * 1000;
  const now = Date.now();
  for (const [id, session] of vectorStore.entries()) {
    if (now - session.createdAt > ONE_HOUR) vectorStore.delete(id);
  }
}
setInterval(clearOldSessions, 15 * 60 * 1000); // cleanup every 15 min

module.exports = {
  chunkText,
  embedBatch,
  retrieveRelevant,
  storeSession,
  getSession,
};
