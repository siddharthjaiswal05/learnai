const BASE = "/api";

async function postJSON(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const fetchQuestion = (topic, difficulty, askedTopics, sessionId) =>
  postJSON("/question", { topic, difficulty, askedTopics, sessionId });

export const fetchDoubt = (topic, question, doubt, sessionId) =>
  postJSON("/doubt", { topic, question, doubt, sessionId });

export const fetchHint = (question, options, topic) =>
  postJSON("/hint", { question, options, topic });

export const fetchLearningPath = (topic, score, total, weakAreas, strongAreas, peakDifficulty) =>
  postJSON("/learning-path", { topic, score, total, weakAreas, strongAreas, peakDifficulty });

export const fetchFlashcards = (sessionId, count = 8) =>
  postJSON("/flashcards", { sessionId, count });

export const rephraseQuestion = (question, topic) =>
  postJSON("/rephrase", { question, topic });

export async function uploadPDF(file) {
  const formData = new FormData();
  formData.append("pdf", file);
  const res = await fetch(`${BASE}/upload-pdf`, { method: "POST", body: formData });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload failed");
  return data;
}
