require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const { chunkText, embedBatch, retrieveRelevant, storeSession, getSession } = require("./rag");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "10mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

const MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
const API_KEY = process.env.GEMINI_API_KEY;

// ─── Helper: Call Gemini (with rate-limit retry) ─────────────────────────
async function callGemini(prompt, maxTokens = 2048, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(`${GEMINI_URL}?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.7 },
      }),
    });
    const data = await res.json();
    if (data.error) {
      // If rate-limited, wait and retry
      if (data.error.message?.includes("quota") && attempt < retries) {
        console.log(`⏳ Rate limited, waiting 8s (attempt ${attempt + 1}/${retries})...`);
        await new Promise((r) => setTimeout(r, 8000));
        continue;
      }
      throw new Error(data.error.message);
    }
    return data.candidates[0].content.parts[0].text;
  }
}

// ─── Helper: Call Gemini + parse JSON with auto-retry on bad JSON ────────
async function callGeminiJSON(prompt, maxTokens = 2048, jsonRetries = 3) {
  let lastError;
  for (let attempt = 0; attempt < jsonRetries; attempt++) {
    try {
      const text = await callGemini(prompt, maxTokens);
      const cleaned = text.replace(/```json|```/g, "").trim();
      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err;
      console.log(`⚠ JSON parse failed (attempt ${attempt + 1}/${jsonRetries}): ${err.message}`);
    }
  }
  throw lastError;
}

// ─── 1. Upload PDF → Chunk → Embed → Store ───────────────────────────────
app.post("/api/upload-pdf", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No PDF uploaded" });

    console.log(`📄 Processing PDF: ${req.file.originalname} (${(req.file.size / 1024).toFixed(1)} KB)`);

    // 1. Parse PDF
    const data = await pdfParse(req.file.buffer);
    const text = data.text;
    if (!text || text.length < 100) {
      return res.status(400).json({ error: "PDF appears empty or unreadable" });
    }

    // 2. Chunk
    const chunks = chunkText(text);
    console.log(` Chunked into ${chunks.length} pieces`);

    // 3. Embed all chunks
    const embeddings = await embedBatch(chunks, API_KEY);
    console.log(` Generated ${embeddings.length} embeddings`);

    // 4. Store with a session ID
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    storeSession(sessionId, chunks, embeddings, {
      filename: req.file.originalname,
      pages: data.numpages,
    });

    // 5. Auto-detect topic from first chunk
    const detectTopicPrompt = `Identify the main subject/topic of this educational text in 2-4 words. Respond with just the topic, no explanation.\n\nText: ${chunks[0].slice(0, 500)}`;
    let detectedTopic = "Uploaded Material";
    try {
      detectedTopic = (await callGemini(detectTopicPrompt, 50)).trim().replace(/['"]/g, "");
    } catch (e) {}

    res.json({
      sessionId,
      chunks: chunks.length,
      pages: data.numpages,
      detectedTopic,
      filename: req.file.originalname,
    });
  } catch (err) {
    console.error("PDF upload error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 2. Generate Quiz Question (with optional RAG) ───────────────────────
app.post("/api/question", async (req, res) => {
  const { topic, difficulty, askedTopics = [], sessionId } = req.body;
  if (!topic || !difficulty) {
    return res.status(400).json({ error: "topic and difficulty are required" });
  }

  try {
    let contextBlock = "";
    if (sessionId && getSession(sessionId)) {
      // RAG: retrieve relevant chunks
      const relevant = await retrieveRelevant(sessionId, `${difficulty} ${topic} question`, API_KEY, 3);
      if (relevant.length) {
        contextBlock = `\n\nGenerate the question STRICTLY based on this study material:\n---\n${relevant.join("\n\n---\n\n")}\n---\n`;
      }
    }

    const prompt = `You are a quiz generator. Generate a ${difficulty} difficulty multiple choice question about: ${topic}.
${contextBlock}
Do NOT repeat these previously covered topics: ${askedTopics.slice(-5).join(" | ") || "none yet"}.
Respond ONLY with valid JSON, no markdown formatting, no extra text, no code fences. Keep the explanation under 30 words to fit in token limits:
{
  "question": "...",
  "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
  "correct": 0,
  "explanation": "Short explanation under 30 words.",
  "topic": "specific subtopic name"
}
"correct" is the 0-based index (0, 1, 2, or 3) of the correct option.`;

    const question = await callGeminiJSON(prompt, 2048);
    res.json(question);
  } catch (err) {
    console.error("Question error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 3. Doubt Solver (with optional RAG) ─────────────────────────────────
app.post("/api/doubt", async (req, res) => {
  const { topic, question: currentQ, doubt, sessionId } = req.body;
  if (!topic || !doubt) {
    return res.status(400).json({ error: "topic and doubt are required" });
  }

  try {
    let contextBlock = "";
    if (sessionId && getSession(sessionId)) {
      const relevant = await retrieveRelevant(sessionId, doubt, API_KEY, 3);
      if (relevant.length) {
        contextBlock = `\n\nUse this study material to answer (cite specific information from it):\n---\n${relevant.join("\n\n---\n\n")}\n---\n`;
      }
    }

    const prompt = `You are a helpful tutor for the subject: "${topic}".
${currentQ ? `The student is currently on this question: "${currentQ}"` : ""}
${contextBlock}
Student's doubt: ${doubt}
Answer clearly and concisely in 2-3 sentences. Be educational and encouraging.`;

    const answer = await callGemini(prompt, 1024);
    res.json({ answer });
  } catch (err) {
    console.error("Doubt error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 4. AI Hint (without revealing the answer) ───────────────────────────
app.post("/api/hint", async (req, res) => {
  const { question, options, topic } = req.body;
  if (!question) return res.status(400).json({ error: "question is required" });

  const prompt = `You are a helpful tutor. The student is stuck on this multiple choice question:
Question: ${question}
Options: ${(options || []).join(", ")}
Topic: ${topic || "general"}

Provide a SHORT helpful hint (1-2 sentences max) that guides them toward the answer WITHOUT directly revealing it. Focus on the concept or approach. Do not mention any option letter.`;

  try {
    const hint = await callGemini(prompt, 300);
    res.json({ hint });
  } catch (err) {
    console.error("Hint error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 5. Personalized Learning Path ───────────────────────────────────────
app.post("/api/learning-path", async (req, res) => {
  const { topic, score, total, weakAreas, strongAreas, peakDifficulty } = req.body;
  const accuracy = Math.round((score / total) * 100);

  const prompt = `A student just completed a quiz on "${topic}".
Score: ${score}/${total} (${accuracy}%)
Weak areas: ${weakAreas?.join(", ") || "none identified"}
Strong areas: ${strongAreas?.join(", ") || "general"}
Peak difficulty reached: ${peakDifficulty}

Generate a personalized 5-step study plan to help them improve. Be specific, actionable, and encouraging.
Format as numbered steps (1. ... 2. ... etc). Keep it concise under 150 words.`;

  try {
    const plan = await callGemini(prompt, 1024);
    res.json({ plan });
  } catch (err) {
    console.error("Learning path error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 6. Generate Flashcards from PDF (RAG) ───────────────────────────────
app.post("/api/flashcards", async (req, res) => {
  const { sessionId, count = 8 } = req.body;
  if (!sessionId) return res.status(400).json({ error: "sessionId required" });

  const session = getSession(sessionId);
  if (!session) return res.status(404).json({ error: "Session not found. Re-upload PDF." });

  try {
    // Take a sample of chunks (spread across the document)
    const chunks = session.chunks;
    const sampleSize = Math.min(5, chunks.length);
    const step = Math.max(1, Math.floor(chunks.length / sampleSize));
    const sampled = [];
    for (let i = 0; i < chunks.length && sampled.length < sampleSize; i += step) {
      sampled.push(chunks[i].text);
    }

    const prompt = `Based on this study material, generate ${count} flashcards covering the most important concepts.

Study material:
---
${sampled.join("\n\n---\n\n")}
---

Respond ONLY with valid JSON array, no markdown, no extra text. Keep each front/back under 20 words:
[
  {"front": "Question or term", "back": "Answer or definition"},
  ...
]
Make flashcards concise, educational, and varied in topic.`;

    const flashcards = await callGeminiJSON(prompt, 3000);
    res.json({ flashcards });
  } catch (err) {
    console.error("Flashcards error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ─── 7. Rephrase Question (for review mode) ──────────────────────────────
app.post("/api/rephrase", async (req, res) => {
  const { question, topic } = req.body;
  if (!question) return res.status(400).json({ error: "question is required" });

  const prompt = `Rephrase this quiz question to test the same concept from a different angle. Keep the same difficulty and topic. Generate fresh new options.

Original question: ${question}
Topic: ${topic}

Respond ONLY with valid JSON, no markdown. Keep explanation under 30 words:
{
  "question": "...",
  "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
  "correct": 0,
  "explanation": "...",
  "topic": "${topic}"
}`;

  try {
    const result = await callGeminiJSON(prompt, 2048);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Health Check ────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok", provider: "gemini", model: MODEL }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(` LearnAI v2 backend running on http://localhost:${PORT}`);
  console.log(`   Model: ${MODEL} (Gemini)`);
  console.log(`   RAG: Embeddings + In-memory vector store`);
});