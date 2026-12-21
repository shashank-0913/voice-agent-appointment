# Aura — Voice Receptionist

Minimalist full-stack voice receptionist powered by **React + Vite + Tailwind CSS**, **Express.js**, and **`@elevenlabs/react`**. Works immediately in **Demo Mode** without spending ElevenLabs credits, including a **Simulate Full Call** flow that executes all 4 agent tools live.

## Features

- **Minimalist Voice UI**: Clean Light/Dark toggle, centered animated voice orb (`idle`, `listening`, `thinking`, `speaking`), Start/End Call, Mute toggle, and collapsible live transcript drawer.
- **Live Side Panel (3 Tabs)**:
  - **Activity**: Logs every tool call with timestamp, latency, source (`live`, `simulated`, `demo`), expandable arguments, and JSON response.
  - **Bookings**: Confirmed appointments with confirmation code, date/time, service, phone, notes, and cancel button.
  - **Feedback**: Caller satisfaction ratings with average score and review cards.
- **ElevenLabs Integration**: Uses `@elevenlabs/react` (`useConversation`) with `VITE_ELEVENLABS_AGENT_ID`, backend signed URLs from `GET /api/get-signed-url`, and `clientTools` wired for:
  - `get_business_timings`
  - `check_available_slots`
  - `book_appointment`
  - `collect_feedback`
- **Demo Fallback & Full Call Simulator**: Automatically falls back when API keys are omitted or credits aren't configured. Click **Simulate Full Call** to run all 4 tools sequentially and watch all 3 tabs update live.
- **Modular Express Backend (`/server`)**:
  - `server/index.js` — Express server with CORS, `/api/health`, `/api/prompts`, `/api/state`, `/api/get-signed-url`, `/api/agent/tool`, `/api/bookings/:id`, `/api/reset`
  - `server/prompts.js` — Receptionist persona, system prompt, business hours/services, and tool schemas
  - `server/tools.js` — Tool handlers & in-memory state store
- **Vercel Ready**: Root `vercel.json` includes SPA rewrite rules (`source: "/(.*)"`, `destination: "/index.html"`).

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment (optional for Demo Mode)**
   ```bash
   cp .env.example .env
   ```
   Fill in `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`, and `VITE_ELEVENLABS_AGENT_ID` to enable live ElevenLabs voice calls. Leave blank to run in Demo Mode.

3. **Run frontend + backend together**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Express API: `http://localhost:3001` (proxied automatically via `/api`)

## Production Build & Vercel Deployment

```bash
npm run build
```

Deploy the frontend directly on Vercel — `vercel.json` rewrites all routes to `/index.html` so page refreshes never 404. Host `/server` on any Node host (e.g., Render, Railway, Fly.io) and set `VITE_API_BASE_URL` in your Vercel environment variables.
