# PocketBuddy AI 🚀

> Intelligent Financial & Wellness Companion for College Students

## Setup Instructions

### 1. Configure Environment Variables

**Server** — Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=pocketbuddy_jwt_secret_2024_change_me
GEMINI_API_KEY=your_gemini_api_key
NODE_ENV=development
```

Get your Gemini API key from: https://makersuite.google.com/app/apikey

**Client** — `client/.env` is already configured:
```env
VITE_API_URL=http://localhost:5000/api
```

### 2. Start the Backend

```bash
cd server
npm run dev
```
Server runs on **http://localhost:5000**

### 3. Start the Frontend

```bash
cd client
npm run dev
```
Frontend runs on **http://localhost:5173**

---

## Features

| Module | Description |
|--------|-------------|
| 💳 Expense Tracking | Manual, Voice, UPI Screenshot |
| 🎯 Budget Planner | Monthly budget with daily allowance |
| 🧘 Wellness | Sleep, stress, mood tracking |
| 🔥 Burnout Detection | AI-powered risk scoring |
| 🤖 AI Coach | Gemini-powered chat assistant |
| 📸 Screenshot Analyzer | Gemini Vision extracts UPI transactions |
| 🎙️ Voice Logging | Web Speech API + Gemini NLP |
| 📊 Smart Dashboard | Charts + AI insights |

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS + Recharts
- **Backend**: Node.js + Express (MVC)
- **Database**: MongoDB + Mongoose
- **AI**: Google Gemini 1.5 Flash (Chat, Vision, NLP)
- **Auth**: JWT

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

GET/POST /api/expenses
PUT/DELETE /api/expenses/:id
GET    /api/expenses/analytics/monthly
GET    /api/expenses/analytics/breakdown
GET    /api/expenses/summary

GET/POST /api/budget

POST   /api/wellness
GET    /api/wellness/history
GET    /api/wellness/trends
GET    /api/wellness/health-connect/sync

POST   /api/ai/chat
POST   /api/ai/analyze-screenshot
POST   /api/ai/analyze-voice
GET    /api/ai/insights
POST   /api/ai/generate-insights
```
