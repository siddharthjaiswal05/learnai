import { useEffect, useState, useRef } from "react";
import { fetchLearningPath } from "../api";

const DIFF_COLORS = { Easy: "#34d399", Medium: "#fbbf24", Hard: "#f97316", Expert: "#f87171" };
const DIFFS = ["Easy", "Medium", "Hard", "Expert"];
const DIFF_HEIGHTS = { Easy: 25, Medium: 40, Hard: 55, Expert: 70 };

export default function ReportScreen({ quizState, totalQuestions, onRestart, onFlashcards }) {
  const [learningPath, setLearningPath] = useState("");
  const [pathLoading, setPathLoading] = useState(true);
  const planRef = useRef(null);
  const fetchedRef = useRef(false);

  const accuracy = Math.round((quizState.score / totalQuestions) * 100);
  const peakDiff = quizState.diffHistory.reduce((a, b) => DIFFS.indexOf(b) > DIFFS.indexOf(a) ? b : a, "Easy");
  const wrongTopics = [...new Set(quizState.history.filter((h) => !h.correct).map((h) => h.topic).filter(Boolean))];
  const rightTopics = [...new Set(quizState.history.filter((h) => h.correct).map((h) => h.topic).filter(Boolean))];

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    fetchLearningPath(quizState.topic, quizState.score, totalQuestions, wrongTopics, rightTopics, peakDiff)
      .then(({ plan }) => setLearningPath(plan))
      .catch(() => setLearningPath("Could not generate learning path."))
      .finally(() => setPathLoading(false));
  }, []);

  const emoji = accuracy >= 70 ? "🎉" : accuracy >= 40 ? "💪" : "📚";
  const scrollToPlan = () => planRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div style={{ maxWidth: 620, margin: "2rem auto", padding: "0 1.5rem 3rem", animation: "fadeIn 0.4s ease" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4 }}>Your Results {emoji}</h1>
      <p style={{ color: "var(--text2)", fontSize: 14, marginBottom: "1.2rem" }}>
        Topic: {quizState.topic} · {accuracy >= 70 ? "Excellent!" : accuracy >= 40 ? "Good effort, keep going!" : "Room to grow — check your learning path below."}
      </p>

      {/* Primary CTAs */}
      <div style={{ display: "flex", gap: 10, marginBottom: "1.5rem", flexWrap: "wrap" }}>
        <button onClick={scrollToPlan} style={{
          flex: "1 1 200px",
          background: "linear-gradient(135deg, var(--accent), var(--accent2))",
          border: "none", borderRadius: 12, padding: "12px 16px",
          fontSize: 14, fontWeight: 600, color: "white",
        }}> View Study Plan →</button>
        {quizState.sessionId && (
          <button onClick={onFlashcards} style={{
            flex: "1 1 200px",
            background: "var(--bg3)", border: "1px solid var(--border2)",
            borderRadius: 12, padding: "12px 16px",
            fontSize: 14, fontWeight: 600, color: "var(--text)",
          }}> Generate Flashcards →</button>
        )}
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: "1.5rem" }}>
        {[
          { val: `${quizState.score}/${totalQuestions}`, lbl: "Score", color: "var(--green)" },
          { val: `${accuracy}%`, lbl: "Accuracy", color: "var(--accent2)" },
          { val: peakDiff, lbl: "Peak Difficulty", color: DIFF_COLORS[peakDiff] },
        ].map((s) => (
          <div key={s.lbl} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, padding: 14, textAlign: "center" }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: s.color, marginBottom: 2 }}>{s.val}</div>
            <div style={{ fontSize: 12, color: "var(--text2)" }}>{s.lbl}</div>
          </div>
        ))}
      </div>

      {/* Difficulty Timeline */}
      <SectionLabel>Difficulty Progression</SectionLabel>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, padding: "1rem 1.2rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 80 }}>
          {quizState.diffHistory.map((d, i) => {
            const correct = quizState.history[i]?.correct;
            return (
              <div key={i} title={`${d} ${correct ? "✓" : "✗"}`} style={{
                flex: 1, borderRadius: "4px 4px 0 0", minHeight: 8,
                height: DIFF_HEIGHTS[d],
                background: correct === true ? DIFF_COLORS[d] : correct === false ? "rgba(248,113,113,0.4)" : DIFF_COLORS[d] + "55",
              }} />
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
          {Object.entries(DIFF_COLORS).map(([d, c]) => (
            <span key={d} style={{ fontSize: 11, color: c }}>● {d}</span>
          ))}
        </div>
      </div>

      {/* Weak/Strong */}
      {wrongTopics.length > 0 && (
        <>
          <SectionLabel>Areas to Improve</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: "1.2rem" }}>
            {wrongTopics.map((t) => (
              <span key={t} style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.3)", color: "var(--red)", borderRadius: 20, padding: "5px 12px", fontSize: 12 }}>⚠ {t}</span>
            ))}
          </div>
        </>
      )}
      {rightTopics.length > 0 && (
        <>
          <SectionLabel>Strong Areas</SectionLabel>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: "1.5rem" }}>
            {rightTopics.map((t) => (
              <span key={t} style={{ background: "rgba(52,211,153,0.1)", border: "1px solid rgba(52,211,153,0.25)", color: "var(--green)", borderRadius: 20, padding: "5px 12px", fontSize: 12 }}>✓ {t}</span>
            ))}
          </div>
        </>
      )}

      {/* Learning Path */}
      <div ref={planRef}>
        <SectionLabel>Personalized Learning Path</SectionLabel>
      </div>
      <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "1.2rem 1.4rem", marginBottom: "1.5rem" }}>
        {pathLoading ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text2)", fontSize: 14 }}>
            <div style={{ width: 22, height: 22, border: "2px solid var(--border2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
            Generating your personalized study plan...
          </div>
        ) : (
          <p style={{ fontSize: 14, lineHeight: 1.8, color: "var(--text)", whiteSpace: "pre-wrap" }}>{learningPath}</p>
        )}
      </div>

      <button onClick={onRestart} style={{
        width: "100%", background: "var(--bg3)", border: "1px solid var(--border2)",
        borderRadius: 12, padding: 13, fontSize: 15, fontWeight: 600, color: "var(--text)",
      }}>← Back to Home</button>
    </div>
  );
}

function SectionLabel({ children }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10 }}>{children}</div>;
}
