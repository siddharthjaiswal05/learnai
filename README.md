# ✦ LearnAI v2 — AI Study Platform with RAG

> Adaptive AI quizzes + RAG-grounded learning from your own PDFs
> Built with React, Node.js, Gemini API (free) + embeddings

##  Features

###  RAG-Powered
- **PDF Upload** → Chunked → Embedded with Gemini → Stored in vector index
- **PDF-Grounded Questions** — Generated only from your study material
- **PDF-Grounded Doubt Solver** — Answers cite specific PDF sections
- **Flashcards from PDF** — Key concepts extracted via RAG

###  AI-Powered
- **Adaptive Difficulty** — Easy → Expert based on performance
- **AI Hint Button** — Get hints without revealing the answer
- **Personalized Learning Path** — 5-step plan based on weak areas
- **Doubt Solver** — Mid-quiz tutor anytime

###  Retention Features
- **Daily Streak Counter** — Encourages return visits
- **Quiz History** — Last 20 attempts saved locally
- **Bookmark Questions** — Star tough questions, review later
- **Back to Home** — Navigation from every screen



##  Setup

### Step 1 — Backend
```bash
cd backend
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

Get a free Gemini API key at: **https://aistudio.google.com/apikey**

### Step 2 — Frontend
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** 

---

##  RAG Pipeline

```
PDF Upload
    ↓
pdf-parse (extract text)
    ↓
Chunking (500 words, 100 overlap)
    ↓
Gemini text-embedding-004 (batch)
    ↓
In-memory vector store
    ↓
On question/doubt:
    ↓
Embed query → Cosine similarity
    ↓
Top-3 chunks → Inject into prompt
    ↓
Gemini 2.5 Flash-Lite (grounded generation)
```

---

##  Project Structure

```
learnai-v2/
├── backend/
│   ├── server.js       # Express API
│   ├── rag.js          # RAG utilities (chunking, embedding, retrieval)
│   └── package.json
└── frontend/
    └── src/
        ├── App.jsx     # Root + routing
        ├── api.js      # API client
        ├── components/
        │   └── Nav.jsx
        ├── screens/
        │   ├── SetupScreen.jsx       # Home: PDF upload, history, streak
        │   ├── QuizScreen.jsx        # Quiz + hint + bookmark + doubts
        │   ├── ReportScreen.jsx      # Results + study plan
        │   ├── FlashcardsScreen.jsx  # PDF → flashcards
        │   └── BookmarksScreen.jsx   # Saved questions
        └── utils/
            └── storage.js   # localStorage for streak, history, bookmarks
```



##  Tech Stack
- **Frontend**: React 18, Vite
- **Backend**: Node.js, Express, Multer, pdf-parse
- **AI**: Gemini 2.5 Flash-Lite (free tier)
- **Embeddings**: Gemini text-embedding-004 (free)
- **Vector Store**: In-memory Map with cosine similarity
- **Storage**: localStorage (streak, history, bookmarks)
