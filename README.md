# ✦ EDC | Program Attendance System

A full-stack, production-ready attendance management system featuring **face recognition**, **QR code self-registration**, and a complete **admin dashboard**.

![CI](https://github.com/your-org/edc-attendance/actions/workflows/ci.yml/badge.svg)

---

## Features

| Feature | Details |
|---|---|
| 🎥 **Face Recognition** | Auto-detects returning attendees via webcam using `face-api.js` (runs 100% in-browser, no cloud API) |
| 📱 **QR Code Registration** | Generate per-program QR codes; attendees scan to open a mobile-friendly form |
| ✍️ **Manual Entry** | Kiosk form for walk-in attendees |
| 📊 **Admin Dashboard** | Live stats, per-program charts, recent activity |
| 📋 **Attendance Records** | Search, filter, paginate, edit, delete |
| 📌 **Program Management** | Full CRUD — name, date, location, active/inactive |
| 🔐 **JWT Auth** | Secure admin login with bcrypt passwords |
| 🐳 **Docker Ready** | Single `docker-compose up` for full stack |

---

## Tech Stack

**Frontend** — React 18 · Vite · Tailwind CSS · face-api.js · Zustand · React Query · React Router v6

**Backend** — Node.js · Express · better-sqlite3 · JWT · bcryptjs · Multer · Winston · Helmet

---

## Quick Start (Local Development)

### Prerequisites
- Node.js ≥ 18
- npm ≥ 9
- A webcam (for face recognition features)
- `python3`, `make`, `g++` (for native SQLite build)

### 1. Clone & Install

```bash
git clone https://github.com/your-org/edc-attendance.git
cd edc-attendance

# Install backend
cd backend && npm install && cd ..

# Install frontend
cd frontend && npm install && cd ..
```

### 2. Configure Environment

```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env — at minimum change JWT_SECRET

# Frontend (optional — proxy is pre-configured for dev)
cp frontend/.env.example frontend/.env
```

### 3. Seed Sample Data (optional)

```bash
cd backend && node src/utils/seed.js
```

### 4. Start Development Servers

```bash
# Terminal 1 — Backend (port 5000)
cd backend && npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend && npm run dev
```

Open **http://localhost:5173**

**Default admin credentials:** `admin` / `edc@2024`

---

## Usage Guide

### Kiosk Mode (`/`)
The main screen runs continuously at an event entrance.

1. **Face Recognition** — Camera scans automatically every 3 seconds. When a registered attendee is detected, their details appear with a **"Confirm — This is me"** button.
2. **Manual Entry** — Click "Add Manually" to show the form (name, mobile, program).
3. **QR Code Tab** — Generate a printable QR code for any active program.

### Self-Registration via QR (`/register/:programId`)
Attendees scan the QR code with their phone:
- Program is pre-filled and locked
- They enter First Name, Last Name, Mobile
- Optional: allow camera access for future auto-recognition
- Submits instantly with success confirmation

### Admin Panel (`/admin`)
- **Dashboard** — Total attendance, today's count, face profiles, per-program bar chart, recent activity feed
- **Attendance** — Full table with search + program filter, pagination, inline edit/delete
- **Programs** — Add, edit, activate/deactivate, delete programs

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `NODE_ENV` | `development` | `development` or `production` |
| `JWT_SECRET` | — | **Required.** Min 32 chars random string |
| `JWT_EXPIRES_IN` | `8h` | Token lifespan |
| `DB_PATH` | `./data/attendance.db` | SQLite file path |
| `FACES_PATH` | `./data/faces` | Face image storage directory |
| `ADMIN_USERNAME` | `admin` | Initial admin username |
| `ADMIN_PASSWORD` | `edc@2024` | Initial admin password |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed origins |
| `RATE_LIMIT_MAX` | `200` | Requests per 15 min window |

Generate a secure JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | *(empty — uses Vite proxy)* | Backend API URL for production builds |

---

## Deployment

### Option A — Docker Compose (Recommended for VPS)

```bash
# Copy and configure
cp backend/.env.example backend/.env
# Edit backend/.env with production values

# Build and start
docker-compose up -d --build

# View logs
docker-compose logs -f
```

Runs on **port 80** (frontend) and **5000** (backend). Add an Nginx reverse proxy for HTTPS.

### Option B — Render + Vercel (Free Tier)

**Backend → Render**
1. Fork this repo to GitHub
2. New Web Service on [render.com](https://render.com) → connect repo
3. Render auto-detects `render.yaml` — click Deploy
4. Add environment variables in Render dashboard (especially `JWT_SECRET` and `ADMIN_PASSWORD`)
5. Add a **Disk** (1 GB) mounted at `/opt/render/project/src/backend/data`

**Frontend → Vercel**
1. Import repo on [vercel.com](https://vercel.com)
2. Framework: Vite · Root: `frontend`
3. Set env var: `VITE_API_URL=https://your-render-service.onrender.com/api`
4. Deploy

### Option C — Railway (Backend) + Vercel (Frontend)

```bash
# Install Railway CLI
npm install -g @railway/cli
railway login

# Deploy backend
railway init
railway up
railway variables set JWT_SECRET=<your-secret>
railway variables set ADMIN_PASSWORD=<your-password>
```

Then deploy frontend to Vercel as above.

---

## API Reference

All admin endpoints require `Authorization: Bearer <token>` header.

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Login → returns JWT |
| GET | `/api/auth/me` | Admin | Current user |
| PUT | `/api/auth/change-password` | Admin | Change password |

### Programs
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/programs` | Public | Active programs |
| GET | `/api/programs?all=true` | Public | All programs |
| GET | `/api/programs/:id` | Public | Single program |
| POST | `/api/programs` | Admin | Create program |
| PUT | `/api/programs/:id` | Admin | Update program |
| DELETE | `/api/programs/:id` | Admin | Delete program |

### Attendance
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/attendance` | Public | Submit attendance (multipart/form-data) |
| POST | `/api/attendance/face-match` | Public | Match face descriptor array |
| GET | `/api/attendance` | Admin | List with search/filter/pagination |
| GET | `/api/attendance/stats` | Admin | Dashboard stats |
| GET | `/api/attendance/:id` | Admin | Single record |
| PUT | `/api/attendance/:id` | Admin | Update record |
| DELETE | `/api/attendance/:id` | Admin | Delete record |

#### Submit Attendance (multipart/form-data)
```
program_id     integer  required
first_name     string   required
last_name      string   required
mobile         string   required
face_descriptor string  optional  JSON array of 128 floats
face_image     file     optional  JPEG image
submitted_via  string   optional  "kiosk" | "qr" | "manual"
```

#### Face Match (JSON)
```json
{ "descriptor": [0.12, -0.34, ...] }  // 128-element float array from face-api.js
```

---

## Face Recognition Architecture

Face recognition runs **entirely in the browser** using [face-api.js](https://github.com/justadudewhohacks/face-api.js):

1. **Models** (6.5 MB total) are bundled in `public/models/` and served as static files
2. **On registration** — `face-api.js` computes a 128-element descriptor from the webcam frame; both the descriptor (JSON) and a cropped face JPEG are sent to the backend
3. **On kiosk scan** — every 3 seconds, the browser computes a descriptor from the live feed and POSTs it to `/api/attendance/face-match`
4. **Backend matching** — compares the submitted descriptor against all stored descriptors using Euclidean distance; threshold is `0.45` (configurable)
5. **No cloud, no API fees** — all ML inference is on-device via WebGL/WASM

Models used:
- `tiny_face_detector` — fast face detection
- `face_landmark_68_tiny` — facial landmark alignment
- `face_recognition_net` — 128-D descriptor extraction

---

## Project Structure

```
edc-attendance/
├── backend/
│   ├── src/
│   │   ├── config/database.js    # SQLite schema + init
│   │   ├── middleware/auth.js    # JWT middleware
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── programs.js
│   │   │   └── attendance.js     # Face match logic here
│   │   ├── utils/
│   │   │   ├── logger.js         # Winston logger
│   │   │   └── seed.js           # Sample data seeder
│   │   └── server.js             # Express app entry
│   ├── data/                     # SQLite DB + face images (gitignored)
│   ├── logs/                     # Winston log files (gitignored)
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/
│   ├── public/models/            # face-api.js model weights (6.5 MB)
│   ├── src/
│   │   ├── components/
│   │   │   ├── face/CameraView.jsx
│   │   │   └── ui/index.jsx
│   │   ├── hooks/useFaceRecognition.js
│   │   ├── lib/api.js            # Axios client
│   │   ├── pages/
│   │   │   ├── kiosk/            # KioskPage, ManualEntryForm, QRPanel
│   │   │   ├── public/           # PublicRegisterPage (QR form)
│   │   │   └── admin/            # Login, Layout, Dashboard, Attendance, Programs
│   │   ├── store/authStore.js    # Zustand auth state
│   │   ├── App.jsx               # Routes
│   │   └── main.jsx              # Entry + providers
│   ├── Dockerfile
│   └── .env.example
│
├── .github/workflows/
│   ├── ci.yml                    # Build + test on every push
│   └── deploy.yml                # Production deploy on main
├── docker-compose.yml
├── render.yaml
├── vercel.json
└── railway.json
```

---

## Security Notes

- JWT tokens expire after 8 hours
- Passwords hashed with bcrypt (cost factor 12)
- Rate limiting: 200 req/15 min globally, 10 req/15 min on login
- Helmet.js sets secure HTTP headers
- CORS restricted to configured origins
- Face images stored server-side only; descriptors not exposed via API
- Input validation on all endpoints
- SQL injection prevented by parameterised queries (better-sqlite3)

---

## License

MIT © EDC
