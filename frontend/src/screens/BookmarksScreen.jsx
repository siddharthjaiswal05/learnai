import { useState } from "react";
import { getBookmarks, removeBookmark } from "../utils/storage";

const LETTERS = ["A", "B", "C", "D"];

export default function BookmarksScreen({ onBack }) {
  const [bookmarks, setBookmarks] = useState(getBookmarks());
  const [expanded, setExpanded] = useState(null);

  const handleRemove = (q) => {
    removeBookmark(q);
    setBookmarks(getBookmarks());
  };

  return (
    <div style={{ maxWidth: 620, margin: "2rem auto", padding: "0 1.5rem 3rem", animation: "fadeIn 0.4s ease" }}>
      <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 4 }}>Bookmarked Questions ⭐</h1>
      <p style={{ color: "var(--text2)", fontSize: 14, marginBottom: "1.5rem" }}>
        {bookmarks.length} saved · Review your toughest questions
      </p>

      {bookmarks.length === 0 ? (
        <div style={{ background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 16, padding: "2.5rem", textAlign: "center", color: "var(--text2)", fontSize: 14 }}>
          <div style={{ fontSize: 36, marginBottom: 8 }}>⭐</div>
          <div style={{ fontWeight: 600, marginBottom: 4, color: "var(--text)" }}>No bookmarks yet</div>
          <div>Star questions during quizzes to save them here.</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {bookmarks.map((b, i) => {
            const isOpen = expanded === i;
            return (
              <div key={i} style={{ background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
                <div onClick={() => setExpanded(isOpen ? null : i)} style={{ padding: "12px 16px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, color: "var(--accent2)", marginBottom: 4, fontWeight: 600 }}>{b.topicSubject || b.topic}</div>
                    <div style={{ fontSize: 14, lineHeight: 1.5, color: "var(--text)" }}>{b.question}</div>
                  </div>
                  <span style={{ fontSize: 18, color: "var(--text3)", flexShrink: 0 }}>{isOpen ? "−" : "+"}</span>
                </div>
                {isOpen && (
                  <div style={{ padding: "0 16px 14px", borderTop: "1px solid var(--border)", paddingTop: 12, animation: "fadeIn 0.2s ease" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
                      {b.options?.map((opt, j) => (
                        <div key={j} style={{
                          padding: "8px 12px", borderRadius: 8, fontSize: 13,
                          background: j === b.correctIdx ? "rgba(52,211,153,0.12)" : "var(--bg3)",
                          color: j === b.correctIdx ? "var(--green)" : "var(--text2)",
                          border: j === b.correctIdx ? "1px solid rgba(52,211,153,0.3)" : "1px solid var(--border)",
                          display: "flex", alignItems: "center", gap: 8,
                        }}>
                          <span style={{ fontWeight: 700, fontSize: 11 }}>{LETTERS[j]}</span>
                          {opt.replace(/^[A-D]\)\s*/, "")}
                          {j === b.correctIdx && <span style={{ marginLeft: "auto", fontSize: 11 }}>✓ Correct</span>}
                        </div>
                      ))}
                    </div>
                    {b.explanation && (
                      <div style={{ marginTop: 10, padding: "10px 12px", background: "var(--bg3)", borderRadius: 8, fontSize: 13, color: "var(--text2)", lineHeight: 1.5 }}>
                        <strong style={{ color: "var(--text)" }}>Explanation:</strong> {b.explanation}
                      </div>
                    )}
                    <button onClick={() => handleRemove(b.question)} style={{
                      marginTop: 12, background: "transparent",
                      border: "1px solid rgba(248,113,113,0.3)", color: "var(--red)",
                      borderRadius: 8, padding: "6px 14px", fontSize: 12,
                    }}>Remove bookmark</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <button onClick={onBack} style={{
        marginTop: "2rem", width: "100%", background: "var(--bg3)",
        border: "1px solid var(--border2)", borderRadius: 12, padding: 12,
        fontSize: 14, fontWeight: 600, color: "var(--text)",
      }}>← Back to Home</button>
    </div>
  );
}
