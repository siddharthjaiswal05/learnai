import { useState, useEffect, useCallback } from "react";
import { fetchQuestion, fetchDoubt, fetchHint } from "../api";
import { addBookmark, removeBookmark, isBookmarked } from "../utils/storage";

const DIFF_COLORS = { Easy: "#34d399", Medium: "#fbbf24", Hard: "#f97316", Expert: "#f87171" };
const LETTERS = ["A", "B", "C", "D"];

export default function QuizScreen({ quizState, totalQuestions, onAnswer, onFinish }) {
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [showDoubt, setShowDoubt] = useState(false);
  const [doubtInput, setDoubtInput] = useState("");
  const [doubtLoading, setDoubtLoading] = useState(false);
  const [doubtHistory, setDoubtHistory] = useState([]);
  const [hint, setHint] = useState(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  const loadQuestion = useCallback(async () => {
    setLoading(true); setError(null); setSelected(null);
    setQuestion(null); setHint(null); setBookmarked(false);
    setShowDoubt(false); setDoubtHistory([]);
    try {
      const q = await fetchQuestion(quizState.topic, quizState.difficulty, quizState.askedTopics, quizState.sessionId);
      setQuestion(q);
      setBookmarked(isBookmarked(q.question));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [quizState.topic, quizState.difficulty, quizState.askedTopics, quizState.sessionId]);

  useEffect(() => { loadQuestion(); }, [quizState.currentQ]);

  const handleSelect = (idx) => {
    if (selected !== null) return;
    setSelected(idx);
    onAnswer(question, idx === question.correct);
  };

  const handleNext = () => {
    if (quizState.currentQ >= totalQuestions) onFinish();
  };

  const handleHint = async () => {
    if (hint || hintLoading) return;
    setHintLoading(true);
    try {
      const { hint: h } = await fetchHint(question.question, question.options, question.topic);
      setHint(h);
    } catch {
      setHint("Could not load hint. Try again.");
    } finally {
      setHintLoading(false);
    }
  };

  const handleBookmark = () => {
    if (bookmarked) {
      removeBookmark(question.question);
      setBookmarked(false);
    } else {
      addBookmark({ ...question, topicSubject: quizState.topic });
      setBookmarked(true);
    }
  };

  const handleDoubt = async () => {
    if (!doubtInput.trim() || doubtLoading) return;
    const q = doubtInput.trim();
    setDoubtInput(""); setDoubtLoading(true);
    setDoubtHistory((h) => [...h, { role: "user", text: q }]);
    try {
      const { answer } = await fetchDoubt(quizState.topic, question?.question, q, quizState.sessionId);
      setDoubtHistory((h) => [...h, { role: "ai", text: answer }]);
    } catch {
      setDoubtHistory((h) => [...h, { role: "ai", text: "Sorry, could not get an answer." }]);
    } finally {
      setDoubtLoading(false);
    }
  };

  const progress = (quizState.currentQ / totalQuestions) * 100;
  const diffColor = DIFF_COLORS[quizState.difficulty];

  return (
    <div style={{ maxWidth: 640, margin: "2rem auto", padding: "0 1.5rem", animation: "fadeIn 0.3s ease" }}>
      {/* Progress */}
      <div style={{ background: "var(--bg3)", borderRadius: 99, height: 4, marginBottom: "1.5rem", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${progress}%`, background: "linear-gradient(90deg, var(--accent), var(--green))", borderRadius: 99, transition: "width 0.4s ease" }} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem", fontSize: 13, color: "var(--text2)" }}>
        <span>Question {quizState.currentQ + 1} / {totalQuestions}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {quizState.sessionId && <span style={{ background: "rgba(124,111,255,0.15)", color: "var(--accent2)", padding: "3px 8px", borderRadius: 6, fontSize: 11 }}>📄 RAG</span>}
          <span style={{ fontWeight: 600, color: diffColor }}>{quizState.difficulty}</span>
        </div>
      </div>

      {loading && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "2.5rem", textAlign: "center", color: "var(--text2)", fontSize: 14 }}>
          <div style={{ width: 28, height: 28, border: "2px solid var(--border2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite", margin: "0 auto 1rem" }} />
          Generating {quizState.difficulty} question{quizState.sessionId ? " from your PDF..." : "..."}
        </div>
      )}

      {error && (
        <div style={{ background: "var(--bg2)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 16, padding: "1.5rem", color: "var(--red)", fontSize: 14 }}>
          ❌ {error}
          <button onClick={loadQuestion} style={{ display: "block", marginTop: 10, background: "var(--bg3)", border: "1px solid var(--border2)", borderRadius: 8, padding: "6px 14px", color: "var(--text)", fontSize: 13 }}>Retry</button>
        </div>
      )}

      {question && !loading && (
        <>
          <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "1.5rem", marginBottom: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
              <p style={{ fontSize: 16, lineHeight: 1.6, fontWeight: 500, flex: 1 }}>{question.question}</p>
              <button onClick={handleBookmark} title={bookmarked ? "Remove bookmark" : "Bookmark this"} style={{
                background: "transparent", border: "none", fontSize: 20,
                color: bookmarked ? "var(--yellow)" : "var(--text3)", padding: 0, lineHeight: 1,
              }}>{bookmarked ? "★" : "☆"}</button>
            </div>
          </div>

          {/* Hint */}
          {!selected && (
            <button onClick={handleHint} disabled={hintLoading || !!hint} style={{
              background: "var(--bg3)", border: "1px solid var(--border)",
              borderRadius: 10, padding: "8px 14px", fontSize: 13, color: "var(--text2)",
              marginBottom: "1rem", display: "flex", alignItems: "center", gap: 6,
              opacity: hint ? 0.5 : 1,
            }}>
              💡 {hintLoading ? "Getting hint..." : hint ? "Hint used" : "Get a hint"}
            </button>
          )}
          {hint && (
            <div style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.25)", borderRadius: 10, padding: "10px 14px", fontSize: 13, color: "var(--text)", marginBottom: "1rem", lineHeight: 1.5 }}>
              💡 <strong style={{ color: "var(--yellow)" }}>Hint:</strong> {hint}
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {question.options.map((opt, i) => {
              let border = "1px solid var(--border)", bg = "var(--bg3)", color = "var(--text)";
              if (selected !== null) {
                if (i === question.correct) { border = "1px solid var(--green)"; bg = "rgba(52,211,153,0.12)"; }
                else if (i === selected) { border = "1px solid var(--red)"; bg = "rgba(248,113,113,0.1)"; }
              }
              return (
                <button key={i} onClick={() => handleSelect(i)} disabled={selected !== null} style={{
                  background: bg, border, borderRadius: 12, padding: "13px 16px",
                  textAlign: "left", color, fontSize: 14, display: "flex", alignItems: "center", gap: 10,
                  cursor: selected === null ? "pointer" : "default",
                }}>
                  <span style={{ width: 24, height: 24, borderRadius: 6, background: "var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0 }}>{LETTERS[i]}</span>
                  {opt.replace(/^[A-D]\)\s*/, "")}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <>
              <div style={{
                background: "var(--bg2)",
                border: `1px solid ${selected === question.correct ? "rgba(52,211,153,0.4)" : "rgba(248,113,113,0.3)"}`,
                borderRadius: 12, padding: "1rem 1.2rem", fontSize: 14, lineHeight: 1.6, marginTop: "1.2rem", animation: "fadeIn 0.3s ease",
              }}>
                <span style={{ fontWeight: 600, color: selected === question.correct ? "var(--green)" : "var(--red)" }}>
                  {selected === question.correct ? "✓ Correct! " : "✗ Incorrect — "}
                </span>
                {question.explanation}
              </div>

              <button onClick={handleNext} style={{
                width: "100%",
                background: quizState.currentQ + 1 >= totalQuestions
                  ? "linear-gradient(135deg, var(--accent), var(--accent2))"
                  : "var(--bg3)",
                border: quizState.currentQ + 1 >= totalQuestions ? "none" : "1px solid var(--border2)",
                borderRadius: 12, padding: 13, fontSize: 14, fontWeight: 600,
                color: quizState.currentQ + 1 >= totalQuestions ? "white" : "var(--text)",
                marginTop: "1rem",
              }}>
                {quizState.currentQ + 1 >= totalQuestions ? "📊 View Study Plan →" : "Next Question →"}
              </button>
            </>
          )}
        </>
      )}

      {/* Doubt solver */}
      <button onClick={() => setShowDoubt(!showDoubt)} style={{
        display: "flex", alignItems: "center", gap: 8, background: "var(--bg3)",
        border: "1px solid var(--border)", borderRadius: 12, padding: "10px 14px",
        fontSize: 13, color: "var(--text2)", marginTop: "1rem", width: "100%", textAlign: "left",
      }}>
         Ask a doubt about this topic{quizState.sessionId ? " (will use your PDF)" : ""}
      </button>

      {showDoubt && (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "1.2rem", marginTop: "0.5rem", animation: "fadeIn 0.2s ease" }}>
          {doubtHistory.length > 0 && (
            <div style={{ maxHeight: 220, overflowY: "auto", marginBottom: 10, display: "flex", flexDirection: "column", gap: 8 }}>
              {doubtHistory.map((m, i) => (
                <div key={i} style={{
                  fontSize: 13, padding: "8px 12px", borderRadius: 8, lineHeight: 1.5,
                  background: m.role === "user" ? "rgba(124,111,255,0.15)" : "var(--bg3)",
                  color: m.role === "user" ? "var(--accent2)" : "var(--text)",
                  textAlign: m.role === "user" ? "right" : "left",
                  maxWidth: "85%", alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                }}>{m.text}</div>
              ))}
              {doubtLoading && <div style={{ fontSize: 13, color: "var(--text2)", padding: "8px 12px" }}>Thinking...</div>}
            </div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <input value={doubtInput} onChange={(e) => setDoubtInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleDoubt()}
              placeholder="Ask anything about this topic..." style={{
                flex: 1, background: "var(--bg3)", border: "1px solid var(--border)",
                borderRadius: 8, padding: "9px 12px", color: "var(--text)", fontSize: 13, outline: "none",
              }} />
            <button onClick={handleDoubt} disabled={doubtLoading || !doubtInput.trim()} style={{
              background: "var(--accent)", border: "none", borderRadius: 8,
              padding: "9px 14px", color: "white", fontSize: 13,
              opacity: doubtLoading || !doubtInput.trim() ? 0.5 : 1,
            }}>Ask</button>
          </div>
        </div>
      )}
    </div>
  );
}
