# FitForge 🏋️

An AI-powered personalized fitness and nutrition planner. Enter your body stats, fitness goals, and diet preferences — FitForge uses Google Gemini to generate a complete 7-day workout and meal plan tailored just for you.

---

## Live Demo

- **Frontend:** https://fit-forge-roan.vercel.app
---

## Features

- 🔐 JWT-based authentication (register & login)
- 🧠 AI-generated 7-day fitness + meal plans via Google Gemini
- 📊 Macro breakdown with interactive pie chart (protein, carbs, fat)
- 📅 Full weekly schedule — workouts and meals for every day
- 🕓 Plan history — view all previously generated plans
- 📱 Fully responsive — works on mobile, tablet, and desktop
- 🔒 Rate limiting on auth routes to prevent brute-force attacks

---

## Tech Stack

### Frontend
| Tech | Purpose |
|------|---------|
| React 18 | UI framework |
| React Router v6 | Client-side routing |
| Axios | HTTP requests |
| Recharts | Macro pie chart |
| Vite | Build tool |

### Backend
| Tech | Purpose |
|------|---------|
| Node.js + Express | REST API server |
| MongoDB + Mongoose | Database |
| JSON Web Tokens | Authentication |
| bcrypt | Password hashing |
| Google Gemini API | AI plan generation |
| express-rate-limit | Brute-force protection |

---

## Project Structure

```
FitForge/
├── client/                     # React frontend
│   ├── src/
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Global auth state
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Onboarding.jsx  # 3-step plan builder
│   │   │   ├── Plan.jsx        # Plan display + chart
│   │   │   ├── History.jsx     # Past plans
│   │   │   └── NotFound.jsx
│   │   ├── components/
│   │   │   └── ProtectedRoute.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.local              # Frontend env vars
│   └── package.json
│
├── server/                     # Express backend
│   ├── config/                 # DB connection
│   ├── middleware/             # Auth middleware
│   ├── models/                 # Mongoose schemas
│   ├── routes/
│   │   ├── auth.js             # /api/auth
│   │   ├── plan.js             # /api/plan
│   │   ├── progress.js         # /api/progress
│   │   └── checkin.js          # /api/checkin
│   ├── .env                    # Backend env vars
│   └── index.js                # Entry point
│
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites

- Node.js v18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- Google Gemini API key — get one at [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the repo

```bash
git clone https://github.com/your-username/fitforge.git
cd fitforge
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside `server/`:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_key
GEMINI_API_KEY=your_gemini_api_key
PORT=5000
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
node index.js
```

Server runs at `http://localhost:5000`

### 3. Set up the frontend

```bash
cd ../client
npm install
```

Create a `.env.local` file inside `client/`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

App runs at `http://localhost:5173`

---

## API Reference

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Login and receive JWT | No |

### Plan

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/plan/generate` | Generate a new AI plan | Yes |
| GET | `/api/plan/history` | Get all past plans | Yes |

### Request body for `POST /api/plan/generate`

```json
{
  "age": 25,
  "weight": 70,
  "height": 175,
  "goal": "Lose Weight",
  "fitnessLevel": "Beginner",
  "dietType": "Vegetarian",
  "healthConditions": "None"
}
```

---

## Deployment

- **Backend** → [Render](https://render.com) (Web Service, root dir: `server`)
- **Frontend** → [Vercel](https://vercel.com) (root dir: `client`)

### Environment variables to set on Render

```
MONGO_URI
JWT_SECRET
GEMINI_API_KEY
PORT=10000
NODE_ENV=production
FRONTEND_URL=https://your-app.vercel.app
```

### Environment variables to set on Vercel

```
VITE_API_URL=https://your-backend.onrender.com
```

---

## Environment Variables Reference

| Variable | Where | Description |
|----------|-------|-------------|
| `MONGO_URI` | server | MongoDB connection string |
| `JWT_SECRET` | server | Secret key for signing JWTs |
| `GEMINI_API_KEY` | server | Google Gemini API key |
| `PORT` | server | Port to run the server on |
| `FRONTEND_URL` | server | Allowed CORS origin |
| `VITE_API_URL` | client | Backend API base URL |

---

## Screenshots

> Coming soon

---

## License

MIT — feel free to use and modify.

---

## Author

Built by **Sahithya** · [GitHub](https://github.com/MaragouniSahithya)
