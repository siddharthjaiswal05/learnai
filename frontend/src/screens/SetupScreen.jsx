import { useState, useRef } from "react";
import { uploadPDF } from "../api";
import { getHistory } from "../utils/storage";

const TOPICS = ["UPSC GK", "Machine Learning", "Indian History", "Python", "Economics", "DSA"];

export default function SetupScreen({ onStart, pdfSession, setPdfSession, onViewBookmarks, streak }) {
  const [topic, setTopic] = useState(pdfSession?.detectedTopic || "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);
  const history = getHistory();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadError("Please upload a PDF file");
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadPDF(file);
      setPdfSession(result);
      setTopic(result.detectedTopic);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleStart = () => {
    if (topic.trim()) onStart(topic.trim(), pdfSession?.sessionId);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "2.5rem 1.5rem 3rem" }}>
      <div style={{ maxWidth: 560, width: "100%", animation: "fadeIn 0.4s ease" }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.5px", marginBottom: 6 }}>
          Your AI Study Companion
        </h1>
        <p style={{ color: "var(--text2)", fontSize: 15, marginBottom: "1.8rem" }}>
          Adaptive quizzes · AI doubt solver · RAG · Personalized paths
        </p>

        {/* PDF Upload */}
        <SectionLabel>Upload Study Material (Optional)</SectionLabel>
        {!pdfSession ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            style={{
              background: "var(--bg2)",
              border: "1.5px dashed var(--border2)",
              borderRadius: 12,
              padding: "1.4rem",
              textAlign: "center",
              cursor: uploading ? "wait" : "pointer",
              transition: "all 0.15s",
              marginBottom: "1.4rem",
            }}
            onMouseEnter={(e) => !uploading && (e.currentTarget.style.borderColor = "var(--accent)")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border2)")}
          >
            {uploading ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: "var(--text2)", fontSize: 14 }}>
                <div style={{ width: 18, height: 18, border: "2px solid var(--border2)", borderTopColor: "var(--accent)", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                Processing PDF... chunking & embedding
              </div>
            ) : (
              <>
                <div style={{ fontSize: 28, marginBottom: 6 }}>📄</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>Drop PDF here or click to upload</div>
                <div style={{ fontSize: 12, color: "var(--text2)" }}>Questions will be generated from your material using RAG</div>
              </>
            )}
            <input ref={fileInputRef} type="file" accept="application/pdf" hidden onChange={handleFileChange} />
          </div>
        ) : (
          <div style={{
            background: "rgba(52,211,153,0.08)",
            border: "1px solid rgba(52,211,153,0.3)",
            borderRadius: 12, padding: "0.9rem 1.1rem", marginBottom: "1.4rem",
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
              <span style={{ fontSize: 20 }}>📚</span>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--green)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{pdfSession.filename}</div>
                <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 2 }}>{pdfSession.pages} pages · {pdfSession.chunks} chunks indexed</div>
              </div>
            </div>
            <button onClick={() => setPdfSession(null)} style={{
              background: "transparent", border: "1px solid var(--border2)",
              borderRadius: 6, padding: "4px 10px", fontSize: 12, color: "var(--text2)",
            }}>Remove</button>
          </div>
        )}
        {uploadError && (
          <div style={{ color: "var(--red)", fontSize: 13, marginBottom: 12 }}>⚠ {uploadError}</div>
        )}

        {/* Topic Input */}
        <SectionLabel>{pdfSession ? "Topic (auto-detected from PDF)" : "What do you want to study?"}</SectionLabel>
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleStart()}
          placeholder="e.g. Indian History, Machine Learning, Economics..."
          style={{
            width: "100%", background: "var(--bg2)", border: "1px solid var(--border2)",
            borderRadius: 12, padding: "12px 16px", color: "var(--text)", fontSize: 15, outline: "none",
          }}
        />

        {!pdfSession && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "1rem 0 0" }}>
            {TOPICS.map((t) => (
              <button key={t} onClick={() => setTopic(t)} style={{
                background: topic === t ? "rgba(124,111,255,0.15)" : "var(--bg3)",
                border: `1px solid ${topic === t ? "var(--accent)" : "var(--border)"}`,
                borderRadius: 20, padding: "6px 14px", fontSize: 13,
                color: topic === t ? "var(--accent2)" : "var(--text2)",
              }}>{t}</button>
            ))}
          </div>
        )}

        <button
          onClick={handleStart}
          disabled={!topic.trim()}
          style={{
            width: "100%", background: "linear-gradient(135deg, var(--accent), var(--accent2))",
            border: "none", borderRadius: 12, padding: 14, fontSize: 16, fontWeight: 600,
            color: "white", opacity: topic.trim() ? 1 : 0.4,
            cursor: topic.trim() ? "pointer" : "not-allowed", marginTop: "1.5rem",
          }}>
          Start Adaptive Quiz →
        </button>

        {/* Streak + Bookmarks row */}
        <div style={{ display: "flex", gap: 10, marginTop: "1.5rem" }}>
          {streak.count > 0 && (
            <div style={{
              flex: 1, background: "rgba(251,191,36,0.08)",
              border: "1px solid rgba(251,191,36,0.25)",
              borderRadius: 12, padding: "0.9rem", textAlign: "center",
            }}>
              <div style={{ fontSize: 22 }}> </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "var(--yellow)" }}>{streak.count}</div>
              <div style={{ fontSize: 11, color: "var(--text2)" }}>day streak</div>
            </div>
          )}
          <button onClick={onViewBookmarks} style={{
            flex: 1, background: "var(--bg2)", border: "1px solid var(--border)",
            borderRadius: 12, padding: "0.9rem", textAlign: "center", color: "var(--text)",
          }}>
            <div style={{ fontSize: 22 }}> </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Bookmarks</div>
            <div style={{ fontSize: 11, color: "var(--text2)" }}>Review saved questions</div>
          </button>
        </div>

        {/* Quiz History */}
        {history.length > 0 && (
          <>
            <SectionLabel style={{ marginTop: "1.8rem" }}>Recent Quizzes</SectionLabel>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {history.slice(0, 5).map((h, i) => (
                <div key={i} style={{
                  background: "var(--bg2)", border: "1px solid var(--border)",
                  borderRadius: 10, padding: "10px 14px",
                  display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    {h.hadPdf && <span title="From PDF">📄</span>}
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{h.topic}</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text2)" }}>
                    <span style={{ color: h.accuracy >= 70 ? "var(--green)" : h.accuracy >= 40 ? "var(--yellow)" : "var(--red)", fontWeight: 600 }}>
                      {h.accuracy}%
                    </span>
                    <span style={{ fontSize: 11 }}>{timeAgo(h.date)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Feature cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: "1.8rem" }}>
          {[
            { icon: " ", t: "Adaptive", s: "Difficulty adjusts" },
            { icon: " ", t: "Doubt Solver", s: "Ask mid-quiz" },
            { icon: " ", t: "RAG-grounded", s: "From your PDF" },
          ].map((f) => (
            <div key={f.t} style={{
              background: "var(--bg2)", border: "1px solid var(--border)",
              borderRadius: 12, padding: 14, textAlign: "center",
            }}>
              <div style={{ fontSize: 20, marginBottom: 6 }}>{f.icon}</div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{f.t}</div>
              <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 2 }}>{f.s}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children, style }) {
  return <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, ...style }}>{children}</div>;
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (day > 0) return `${day}d ago`;
  if (hr > 0) return `${hr}h ago`;
  if (min > 0) return `${min}m ago`;
  return "now";
}
