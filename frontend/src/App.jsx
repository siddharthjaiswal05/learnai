import { useState, useCallback, useEffect } from "react";
import SetupScreen from "./screens/SetupScreen";
import QuizScreen from "./screens/QuizScreen";
import ReportScreen from "./screens/ReportScreen";
import FlashcardsScreen from "./screens/FlashcardsScreen";
import BookmarksScreen from "./screens/BookmarksScreen";
import Nav from "./components/Nav";
import { getStreak, updateStreak, addToHistory } from "./utils/storage";

const TOTAL_QUESTIONS = 10;
const DIFFS = ["Easy", "Medium", "Hard", "Expert"];

const initialQuiz = () => ({
  topic: "",
  sessionId: null,
  currentQ: 0,
  difficulty: "Easy",
  score: 0,
  history: [],
  consecutiveCorrect: 0,
  consecutiveWrong: 0,
  askedTopics: [],
  diffHistory: [],
});

export default function App() {
  const [screen, setScreen] = useState("setup");
  const [quizState, setQuizState] = useState(initialQuiz());
  const [pdfSession, setPdfSession] = useState(null); // { sessionId, filename, topic }
  const [streak, setStreak] = useState(getStreak());

  // Update streak when quiz finishes
  useEffect(() => {
    if (screen === "report") {
      const newStreak = updateStreak();
      setStreak(newStreak);
    }
  }, [screen]);

  const goHome = useCallback(() => {
    setScreen("setup");
    setQuizState(initialQuiz());
  }, []);

  const startQuiz = useCallback((topic, sessionId = null) => {
    setQuizState({ ...initialQuiz(), topic, sessionId });
    setScreen("quiz");
  }, []);

  const adaptDifficulty = useCallback((correct, state) => {
    const idx = DIFFS.indexOf(state.difficulty);
    let { consecutiveCorrect, consecutiveWrong, difficulty } = state;
    if (correct) {
      consecutiveCorrect++; consecutiveWrong = 0;
      if (consecutiveCorrect >= 2 && idx < DIFFS.length - 1) {
        difficulty = DIFFS[idx + 1]; consecutiveCorrect = 0;
      }
    } else {
      consecutiveWrong++; consecutiveCorrect = 0;
      if (consecutiveWrong >= 2 && idx > 0) {
        difficulty = DIFFS[idx - 1]; consecutiveWrong = 0;
      }
    }
    return { consecutiveCorrect, consecutiveWrong, difficulty };
  }, []);

  const recordAnswer = useCallback((question, correct) => {
    setQuizState((prev) => {
      const adapted = adaptDifficulty(correct, prev);
      return {
        ...prev,
        score: prev.score + (correct ? 1 : 0),
        currentQ: prev.currentQ + 1,
        history: [...prev.history, { question: question.question, topic: question.topic, correct, difficulty: prev.difficulty, options: question.options, correctIdx: question.correct, explanation: question.explanation }],
        diffHistory: [...prev.diffHistory, prev.difficulty],
        askedTopics: [...prev.askedTopics, question.topic || question.question.slice(0, 40)],
        ...adapted,
      };
    });
  }, [adaptDifficulty]);

  const finishQuiz = useCallback(() => {
    // Save to history
    const accuracy = Math.round((quizState.score / TOTAL_QUESTIONS) * 100);
    addToHistory({
      topic: quizState.topic,
      score: quizState.score,
      total: TOTAL_QUESTIONS,
      accuracy,
      hadPdf: !!quizState.sessionId,
    });
    setScreen("report");
  }, [quizState]);

  return (
    <>
      <Nav screen={screen} onHome={goHome} quizState={quizState} streak={streak} />
      {screen === "setup" && (
        <SetupScreen
          onStart={startQuiz}
          pdfSession={pdfSession}
          setPdfSession={setPdfSession}
          onViewBookmarks={() => setScreen("bookmarks")}
          streak={streak}
        />
      )}
      {screen === "quiz" && (
        <QuizScreen
          quizState={quizState}
          totalQuestions={TOTAL_QUESTIONS}
          onAnswer={recordAnswer}
          onFinish={finishQuiz}
        />
      )}
      {screen === "report" && (
        <ReportScreen
          quizState={quizState}
          totalQuestions={TOTAL_QUESTIONS}
          onRestart={goHome}
          onFlashcards={() => setScreen("flashcards")}
        />
      )}
      {screen === "flashcards" && (
        <FlashcardsScreen
          sessionId={quizState.sessionId || pdfSession?.sessionId}
          onBack={() => setScreen("report")}
        />
      )}
      {screen === "bookmarks" && <BookmarksScreen onBack={goHome} />}
    </>
  );
}
