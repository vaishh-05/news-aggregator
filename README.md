# PulseFeed — Personalized News Aggregator

A clean, editorial-style news aggregation platform that consolidates headlines from multiple news APIs into a distraction-free reading feed with MongoDB Atlas persistence, 3-bullet summarization, audio briefings, and personalized ranking.

---

## Features

- **Unified Content Aggregation:** Fetches headlines from **NewsAPI** and **GNews**, normalizes disparate schemas into a single article model, deduplicates by URL, estimates reading time, and caches responses for 2 minutes.
- **Editorial Feed & Infinite Scroll:** Highlights the top story in a front-page **Lead Story** hero layout followed by a responsive card grid with `IntersectionObserver`-powered infinite scrolling.
- **Sticky Category Navigation:** Filter across `For You`, `All`, `Tech`, `Finance`, `Global`, and `Sports`, alongside dedicated **Bookmarks** and **History** views.
- **"For You" Personalization & Reading Pulse:** Analyzes your persisted bookmarks and reading history in MongoDB Atlas to rank relevant stories with match reasons and display a **Reading Pulse** category breakdown.
- **3-Bullet Summarization Engine:** Clicking **Summarize** on any card condenses the article into 3 concise bullet points inline without leaving the feed.
- **Hands-Free Audio Briefing:** Built-in browser `speechSynthesis` playback lets you listen to expanded 3-bullet summaries or full articles inside Reading Mode.
- **Distraction-Free Reading Mode & Automatic History:** Clicking any article opens a clean reader modal and automatically records the article to your reading history, with one-click bookmarking.

---

## Tech Stack

- **Frontend:** React, Vite, Axios, Lucide React
- **Backend:** Node.js, Express, Axios, Mongoose
- **Database:** MongoDB Atlas
- **External APIs:** NewsAPI, GNews API

---

## Project Structure

```text
news-aggregator/
├── client/                  # React + Vite frontend
│   ├── index.html
│   └── src/
│       ├── App.jsx
│       ├── App.css
│       ├── api/client.js
│       ├── utils/speech.js
│       └── components/
│           ├── ArticleCard.jsx
│           ├── CategoryBar.jsx
│           ├── ReaderModal.jsx
│           └── ReadingPulse.jsx
└── server/                  # Express + Mongoose backend
    ├── index.js
    ├── config/db.js
    ├── models/UserArticle.js
    ├── routes/api.js
    └── services/
        ├── newsAggregator.js
        ├── personalizer.js
        └── summarizer.js
```

---

## Getting Started

### 1. Prerequisites
- Node.js (v18+)
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster URI
- API keys from [NewsAPI](https://newsapi.org/) and/or [GNews](https://gnews.io/)

### 2. Configure Backend Environment
Create `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/news_aggregator?retryWrites=true&w=majority
NEWSAPI_KEY=your_newsapi_key
GNEWS_API_KEY=your_gnews_api_key
```

### 3. Install & Run

**Terminal 1 — Backend (`server/`):**
```bash
cd server
npm install
npm run dev
```

**Terminal 2 — Frontend (`client/`):**
```bash
cd client
npm install
npm run dev
```

*(On Windows PowerShell if `npm.ps1` script execution is restricted, use `npm.cmd` instead of `npm`.)*

Open the Vite URL printed in Terminal 2 (typically `http://localhost:5173`).

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/news?category=All&page=1&limit=10` | Fetch normalized, paginated news (supports `For You` ranking) |
| `POST` | `/api/summarize` | Generate a 3-bullet summary for an article |
| `GET` | `/api/library?type=bookmark\|history` | Fetch user bookmarks or reading history plus Reading Pulse |
| `POST` | `/api/library` | Save an article to bookmarks or reading history |
| `DELETE` | `/api/library/:articleId?type=bookmark` | Remove a bookmarked article |
| `GET` | `/api/pulse` | Compute user reading breakdown and frequent topics |
