# TRAVELMATE AI — Smart Travel Planner

A full-stack AI-powered travel planning web application built with **React**, **TypeScript**, **Tailwind CSS**, **Express**, **Node SQLite (`node:sqlite`)**, **Open-Meteo Weather API**, **Leaflet / OpenStreetMap**, and the **Google Gemini API (`@google/genai`)**.

## Features
- **AI Travel Planner & Itinerary Generator**: Personalized day-wise schedules (Morning, Afternoon, Evening), tourist attractions, local food, transport, accommodation, INR expense breakdown, and practical travel tips powered by Google Gemini on the backend.
- **Interactive Budget Planner**: Live Recharts Donut & Bar breakdowns across Transportation, Accommodation, Food, Activities, Shopping, and Other expenses, plus a standalone travel expense calculator.
- **Destination Explorer**: Curated Indian and international destinations with best time to visit, highlights, live weather via Open-Meteo, and estimated budgets.
- **Interactive Route Map**: OpenStreetMap route visualization via Leaflet plotting itinerary attractions and connecting day-by-day stops (no external paid map key required).
- **AI Travel Chatbot**: Multi-turn travel assistant powered by Gemini answering questions on food, routes, budgets, and attractions.
- **User Accounts & Saved Trips**: Secure scrypt password hashing, Bearer session authentication, profile preferences, saved itineraries, editing, deletion, PDF export (`jsPDF`), and public shareable trip links backed by SQLite (`data/travelmate.db`).
- **Multilingual & Voice Search**: Full UI + AI prompt support for **English**, **Hindi (हिन्दी)**, and **Kannada (ಕನ್ನಡ)** with browser Web Speech API voice search.

## Environment Variables
Create a `.env` file (or configure in AI Studio **Settings > Secrets**):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

## Running Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   npm start
   ```

The SQLite database is automatically created at `data/travelmate.db` on first boot.
