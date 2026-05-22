import { useEffect, useState } from "react";
import { fetchFlashcards } from "../api";

export default function FlashcardsScreen({ sessionId, onBack }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError("No PDF session. Please upload a PDF first.");
      setLoading(false);
      return;
    }
    fetchFlashcards(sessionId, 8)
      .then(({ flashcards }) => setCards(flashcards || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  const next = () => { setFlipped(false); setIdx((i) => Math.min(i + 1, cards.length - 1)); };
  const prev = () => { setFlipped(false); setIdx((i) => Math.max(i - 1, 0)); };

  return (
    <div style={{ maxWidth: 560, margin: "2rem auto", padding: "0 1.5rem 3rem", animation: "fadeIn 0.4s ease" }}>
      <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4 }}>Flashcards 🃏</h1>
      <p style={{ color: "var(--text2)", fontSize: 14, marginBottom: "1.5rem" }}>
        Generated from your PDF using RAG · Click card to flip
      </p>

      {loading && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "3rem", textAlign: "center", color: "var(--text2)", fontSize: 14 }}>
          <div style={{ width: 28, height: 28, border: "2px solid var(--border2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite", margin: "0 auto 1rem" }} />
          Extracting key concepts from your PDF...
        </div>
      )}

      {error && (
        <div style={{ background: "var(--bg2)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 16, padding: "1.5rem", color: "var(--red)", fontSize: 14 }}>
          ❌ {error}
        </div>
      )}

      {!loading && !error && cards.length > 0 && (
        <>
          <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 10, textAlign: "center" }}>
            Card {idx + 1} of {cards.length}
          </div>

          <div onClick={() => setFlipped(!flipped)} style={{
            background: flipped
              ? "linear-gradient(135deg, rgba(52,211,153,0.1), rgba(124,111,255,0.05))"
              : "var(--bg2)",
            border: `1px solid ${flipped ? "rgba(52,211,153,0.3)" : "var(--border2)"}`,
            borderRadius: 20, padding: "2.5rem 1.8rem", minHeight: 280,
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            cursor: "pointer", transition: "all 0.3s",
            position: "relative",
          }}>
            <div style={{ position: "absolute", top: 16, left: 20, fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>
              {flipped ? "Answer" : "Question"}
            </div>
            <p style={{ fontSize: 18, lineHeight: 1.6, textAlign: "center", fontWeight: flipped ? 400 : 600, color: flipped ? "var(--text)" : "var(--text)" }}>
              {flipped ? cards[idx].back : cards[idx].front}
            </p>
            <div style={{ position: "absolute", bottom: 16, fontSize: 11, color: "var(--text3)" }}>
              {flipped ? "Click to see question" : "Click to reveal answer"}
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: "1.5rem" }}>
            <button onClick={prev} disabled={idx === 0} style={{
              flex: 1, background: "var(--bg3)", border: "1px solid var(--border2)",
              borderRadius: 12, padding: 11, fontSize: 14, color: "var(--text)",
              opacity: idx === 0 ? 0.4 : 1, cursor: idx === 0 ? "not-allowed" : "pointer",
            }}>← Previous</button>
            <button onClick={next} disabled={idx === cards.length - 1} style={{
              flex: 1, background: "var(--bg3)", border: "1px solid var(--border2)",
              borderRadius: 12, padding: 11, fontSize: 14, color: "var(--text)",
              opacity: idx === cards.length - 1 ? 0.4 : 1,
            }}>Next →</button>
          </div>

          {/* Progress dots */}
          <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: "1.2rem" }}>
            {cards.map((_, i) => (
              <div key={i} style={{
                width: i === idx ? 18 : 6, height: 6, borderRadius: 3,
                background: i === idx ? "var(--accent)" : "var(--border2)",
                transition: "all 0.2s",
              }} />
            ))}
          </div>
        </>
      )}

      <button onClick={onBack} style={{
        marginTop: "2rem", width: "100%", background: "var(--bg3)",
        border: "1px solid var(--border2)", borderRadius: 12, padding: 12,
        fontSize: 14, fontWeight: 600, color: "var(--text)",
      }}>← Back to Report</button>
    </div>
  );
}
