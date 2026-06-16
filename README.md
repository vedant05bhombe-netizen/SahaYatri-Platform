# 🚌 Sahayatri — Accessibility-First Public Transport Companion

> Public transport, rebuilt from the ground up for people who need it most.



---

## 📌 The Problem

For millions of people with disabilities, navigating public transport is a daily struggle. Blind users can't read route boards. Deaf commuters miss audio announcements. Mute passengers can't ask for help. Wheelchair users have no way to check ramp access in advance. And women commuting alone lack real-time safety tools.

Existing apps treat accessibility as an afterthought. **Sahayatri puts disabled users at the centre.**

---

## ✨ What Sahayatri Does

Sahayatri personalises the entire transport experience based on the user's disability — from the moment they sign up.

| Mode | Key Features |
|------|-------------|
| 👁️ **Blind** | Voice-guided navigation, audio alerts, hands-free voice commands |
| 👂 **Deaf** | Visual alerts, Help Card to show drivers, live transport updates |
| 🔇 **Mute** | Communication Cards that speak, Type to Display large text |
| ♿ **Physical Disability** | Accessible routes, ramp-friendly stop suggestions, SOS |
| 🛡️ **Women Safety** | Safe route suggestions, quick SOS alert |

---

## 🚀 Features

- **Personalised Onboarding** — Select your accessibility need during registration, land directly on your dashboard
- **Role-Based Dashboard** — Every feature, colour, and action adapts to your mode
- **Voice Control** — Hands-free navigation for blind users
- **Help Card** — Full-screen card for deaf users to show drivers ("I am deaf, alert me at my stop")
- **Communication Cards** — Pre-built phrases that speak out loud for mute users
- **Type to Display** — Type any message and show it as large on-screen text
- **Route Planning** — Accessible route suggestions between stops
- **Live Transport** — Real-time arrivals and nearby stop information
- **Ticket Booking** — Direct links to BMTC (Bus), DMRC (Metro), IRCTC (Train) official portals
- **SOS Alerts** — One-tap emergency alert system

---

## 🛠️ Tech Stack

**Frontend**
- React 18 + Vite
- React Router v6
- Web Speech API (voice control & text-to-speech)
- Context API (auth, voice results)

**Backend**
Java + Spring Boot 3
PostgreSQL
Spring Security + JWT Authentication
Spring Data JPA / Hibernate
REST API

---

## 📁 Project Structure

```
sahayatri-frontend/
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── VoiceButton.jsx
│   │   └── ProtectedRoute.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── VoiceResultsContext.jsx
│   ├── hooks/
│   │   └── useVoiceControl.js
│   ├── pages/
│   │   ├── Home.jsx
│   │   ├── Register.jsx
│   │   ├── Login.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Route.jsx
│   │   ├── Transport.jsx
│   │   ├── Tickets.jsx
│   │   ├── SOS.jsx
│   │   └── Profile.jsx
│   ├── services/
│   │   ├── api.js
│   │   └── voice.js
│   └── App.jsx
```

---

## ⚙️ Getting Started

### Prerequisites
- Node.js v18+
- MongoDB running locally or a MongoDB Atlas URI

### 1. Clone the repo

```bash
git clone https://github.com/your-username/sahayatri.git
cd sahayatri
```

### 2. Setup the Backend

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Start the backend:

```bash
npm run dev
```

### 3. Setup the Frontend

```bash
cd sahayatri-frontend-upd
npm install
```

Create a `.env` file in the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

### 4. Open in browser

```
http://localhost:5173
```

---

## 🔮 Future Scope

- **Vibration & Flash Alerts** — Alternative notifications for deaf users when announcements play
- **Offline Mode** — Core features work without internet connectivity
- **Caregiver Linking** — Family members can track the user's journey live
- **AI Route Learning** — Suggestions improve based on usage patterns
- **Multilingual Support** — Hindi, Marathi, Tamil, and more Indian languages
- **Govt Disability ID Integration** — Priority seating alerts using disability card
- **Driver-Side App** — Notify bus/metro staff in advance when a disabled passenger is on board

---

## 👥 Team

Built at **[Hackathon Name]** — [Date]

---

## 📄 License

MIT License — feel free to use, modify, and build on this.
