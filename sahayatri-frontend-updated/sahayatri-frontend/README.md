# Sahayatri — Frontend

Voice-controlled, accessibility-first transit platform for blind, deaf, mute, physically disabled, and women-safety users. Built with React + Vite + React Router.

## Features

- 🎤 **Voice control everywhere** — press the floating mic button or hit `Space` to speak a command (powered by the Web Speech API + Groq LLM for intent parsing).
- 👁️ **5 accessibility modes** — Blind, Deaf, Mute, Physically Disabled, Women Safety — each with tailored dashboards and quick actions.
- 🗺️ **Route Planner** — accessible route search with wheelchair/step-free/women-safe filters.
- 🚌 **Live Transport** — arrivals, stop alerts, and safe-stop finder.
- 🚨 **SOS** — one-tap (or shake, or voice) emergency alert with live location sent to your trusted contact.
- ♿ Built-in accessibility: skip links, visible focus states, ARIA roles, reduced-motion support, screen-reader-friendly labels.

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env`:

```
VITE_API_URL=http://localhost:8080      # your Spring Boot backend
VITE_GROQ_API_KEY=your_groq_api_key      # https://console.groq.com
```

## Run

```bash
npm run dev
```

Open http://localhost:5173

## Build

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
├── main.jsx                # entry point
├── App.jsx                 # routes + voice control wiring
├── index.css               # global accessibility styles
├── context/
│   ├── AuthContext.jsx          # auth state (token, user, role)
│   └── VoiceResultsContext.jsx  # shares voice-search results between hook & pages
├── hooks/
│   └── useVoiceControl.js  # mic capture, Groq intent parsing, command execution
├── services/
│   ├── api.js               # backend REST calls (matches Spring controllers)
│   └── voice.js             # speech recognition, TTS, Groq parser
├── components/
│   ├── Navbar.jsx
│   ├── VoiceButton.jsx
│   └── ProtectedRoute.jsx
└── pages/
    ├── Home.jsx
    ├── Login.jsx
    ├── Register.jsx
    ├── Categories.jsx       # accessibility mode selection
    ├── Dashboard.jsx        # role-specific dashboard
    ├── Route.jsx            # route planner
    ├── Transport.jsx        # live arrivals / alerts / safe stops
    ├── SOS.jsx               # emergency SOS
    └── Profile.jsx
```

## Backend API expected

This frontend talks to the following endpoints (matching the provided Spring Boot controllers):

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Login, returns token |
| GET | `/user/profile` | Current user profile (Bearer token) |
| GET | `/routes/search?source=&destination=&wheelchairAccessible=&stepFree=&womenSafeMode=` | Search routes |
| POST | `/sos/trigger` | Trigger SOS (Bearer token) |
| GET | `/transport/arrivals?station=` | Live arrivals |
| GET | `/transport/alerts?station=` | Stop alerts |
| GET | `/transport/stations/{id}` | Station info |
| GET | `/transport/stations/safe-stops` | Safe stops |
| GET | `/features/{role}` | Accessibility features for a role |

Role values: `BLIND`, `DEAF`, `MUTE`, `PHYSICAL`, `WOMEN_SAFETY`.

## Voice Commands (try these)

- "go to home" / "go to dashboard" / "go to profile"
- "search route from Nagpur to Mumbai"
- "show arrivals at Central"
- "show safe stops"
- "I am blind" / "I am deaf" (selects accessibility mode)
- "trigger SOS"
- "logout"
