// ─── LocalStorage Helpers for Retention Features ────────────────────────

const KEYS = {
  HISTORY: "learnai_history",
  STREAK: "learnai_streak",
  BOOKMARKS: "learnai_bookmarks",
};

function safeGet(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}
function safeSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// ─── Quiz History ───────────────────────────────────────────────────────
export function getHistory() {
  return safeGet(KEYS.HISTORY, []);
}
export function addToHistory(entry) {
  const hist = getHistory();
  hist.unshift({ ...entry, date: Date.now() });
  safeSet(KEYS.HISTORY, hist.slice(0, 20)); // keep last 20
}

// ─── Streak Tracking ────────────────────────────────────────────────────
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function getStreak() {
  return safeGet(KEYS.STREAK, { count: 0, lastDate: null });
}

export function updateStreak() {
  const today = todayStr();
  const yesterday = yesterdayStr();
  const current = getStreak();

  let newCount;
  if (current.lastDate === today) {
    newCount = current.count; // already counted today
  } else if (current.lastDate === yesterday) {
    newCount = current.count + 1; // continued streak
  } else {
    newCount = 1; // streak broken / new streak
  }
  const updated = { count: newCount, lastDate: today };
  safeSet(KEYS.STREAK, updated);
  return updated;
}

// ─── Bookmarks ──────────────────────────────────────────────────────────
export function getBookmarks() {
  return safeGet(KEYS.BOOKMARKS, []);
}
export function addBookmark(question) {
  const bookmarks = getBookmarks();
  if (bookmarks.find((b) => b.question === question.question)) return;
  bookmarks.unshift({ ...question, savedAt: Date.now() });
  safeSet(KEYS.BOOKMARKS, bookmarks.slice(0, 50));
}
export function removeBookmark(questionText) {
  const filtered = getBookmarks().filter((b) => b.question !== questionText);
  safeSet(KEYS.BOOKMARKS, filtered);
}
export function isBookmarked(questionText) {
  return getBookmarks().some((b) => b.question === questionText);
}
