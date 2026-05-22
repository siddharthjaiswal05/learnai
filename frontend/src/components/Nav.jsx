const DIFF_COLORS = { Easy: "#34d399", Medium: "#fbbf24", Hard: "#f97316", Expert: "#f87171" };

export default function Nav({ screen, onHome, quizState, streak }) {
  const showQuizMeta = screen === "quiz" && quizState;
  const showHomeBtn = screen !== "setup";

  return (
    <nav style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0.9rem 1.5rem", borderBottom: "1px solid var(--border)",
      background: "var(--bg)", position: "sticky", top: 0, zIndex: 100,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {showHomeBtn && (
          <button onClick={onHome} title="Back to home" style={{
            background: "var(--bg3)", border: "1px solid var(--border)",
            borderRadius: 8, padding: "5px 11px", color: "var(--text2)",
            fontSize: 13, display: "flex", alignItems: "center", gap: 4,
          }}>
            ← Home
          </button>
        )}
        <span onClick={onHome} style={{
          fontSize: 18, fontWeight: 700, letterSpacing: "-0.5px", cursor: "pointer",
          background: "linear-gradient(135deg, #a78bfa, #34d399)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
        }}>✦ LearnAI</span>
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        {streak && streak.count > 0 && (
          <span title={`${streak.count}-day streak`} style={{
            background: "rgba(251,191,36,0.12)", border: "1px solid rgba(251,191,36,0.3)",
            borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 600,
            color: "var(--yellow)",
          }}>🔥 {streak.count}</span>
        )}
        {showQuizMeta && (
          <>
            <span style={{
              background: "var(--bg3)", border: "1px solid var(--border2)",
              borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 500,
            }}>{quizState.score}/{quizState.currentQ}</span>
            <span style={{
              borderRadius: 20, padding: "4px 12px", fontSize: 12, fontWeight: 600,
              background: DIFF_COLORS[quizState.difficulty] + "22",
              color: DIFF_COLORS[quizState.difficulty],
              border: `1px solid ${DIFF_COLORS[quizState.difficulty]}44`,
            }}>{quizState.difficulty}</span>
          </>
        )}
      </div>
    </nav>
  );
}
