# ⚖ LexTime — AI-Powered Legal Time Recording

A professional time recording web application for law firms, featuring a calendar interface, real-time timer, AI-powered description improvement, and billing analytics.

## Features

- **📅 Calendar View** — Visual monthly calendar with daily hour totals and per-day entry list
- **⏱ Multi-Timer** — Run simultaneous timers for different matters, auto-rounds to 0.25h
- **✨ AI Description Improvement** — One-click AI enhancement of billing narratives using Claude
- **✦ AI Suggestions** — Get 3 suggested billing descriptions based on matter context
- **📁 Matter Management** — Create and manage matters with client names and billing rates
- **📊 Analytics** — Monthly stats with hours by matter, daily breakdown, and revenue estimates
- **💰 Billing Calculation** — Automatic fee calculation per entry (hours × rate)
- **🗓 Billable/Non-billable** — Flag entries and filter reporting accordingly

---

## Local Development

### Prerequisites
- Node.js 18+
- An Anthropic API key ([get one at console.anthropic.com](https://console.anthropic.com))

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/lextime.git
cd lextime

# 2. Install all dependencies
npm run install:all

# 3. Configure environment
cp .env.example server/.env
# Edit server/.env and add your ANTHROPIC_API_KEY

# 4. Start the backend (in one terminal)
npm run dev:server

# 5. Start the frontend (in another terminal)
npm run dev:client
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deployment on Railway

### Step 1: Push to GitHub

```bash
cd lextime
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lextime.git
git push -u origin main
```

### Step 2: Create Railway Project

1. Go to [railway.app](https://railway.app) and sign in
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your `lextime` repository
4. Railway will auto-detect the `railway.toml` and begin deploying

### Step 3: Set Environment Variables

In your Railway project dashboard:
1. Click on your service → **"Variables"** tab
2. Add the following:

| Variable | Value |
|----------|-------|
| `ANTHROPIC_API_KEY` | `sk-ant-your-key-here` |
| `NODE_ENV` | `production` |
| `DB_PATH` | `/data` |

### Step 4: Add Persistent Storage (Important!)

The SQLite database needs a persistent volume so data survives redeploys:

1. In Railway, click **"New"** → **"Volume"**
2. Mount it to your service at path `/data`
3. This ensures your time entries are preserved across deployments

### Step 5: Get Your URL

Railway will provide a URL like `https://lextime-production.up.railway.app`.

---

## Architecture

```
lextime/
├── client/              # React frontend (Create React App)
│   └── src/
│       ├── App.js       # Main app, routing, state
│       ├── components/
│       │   ├── Calendar.js      # Monthly calendar + day panel
│       │   ├── TimerPanel.js    # Real-time timer
│       │   ├── EntryModal.js    # Create/edit entry + AI improve
│       │   ├── MattersPanel.js  # Matter management
│       │   └── StatsPanel.js    # Analytics & charts
│       └── index.css / App.css
├── server/
│   └── index.js         # Express API + SQLite + Anthropic
├── railway.toml         # Railway deployment config
└── package.json         # Root scripts
```

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/entries` | List entries (filter by month/year) |
| GET | `/api/entries/date/:date` | Entries for a specific date |
| POST | `/api/entries` | Create entry |
| PUT | `/api/entries/:id` | Update entry |
| DELETE | `/api/entries/:id` | Delete entry |
| GET | `/api/matters` | List active matters |
| POST | `/api/matters` | Create matter |
| DELETE | `/api/matters/:id` | Archive matter |
| GET | `/api/stats` | Monthly statistics |
| POST | `/api/improve` | AI improve description |
| POST | `/api/suggest` | AI suggest descriptions |

---

## Usage Guide

### Creating Time Entries
1. Click any day on the calendar, or click **"+ New Entry"** in the header
2. Enter matter number (type-ahead autocomplete from your matters list)
3. Adjust hours using the `+/-` buttons (0.25h increments)
4. Write your description, then click **"✨ Improve with AI"** to enhance it
5. Or click **"✦ Suggest"** for AI-generated description ideas
6. Mark as billable/non-billable and set rate if applicable

### Using the Timer
1. Go to the **Timer** tab
2. Enter a matter number and optionally a matter name
3. Click **▶ Start Timer**
4. Use **⏸ Pause** to pause and **▶ Resume** to continue
5. Click **⏹ Save Entry** when done — this pre-fills the entry form with the elapsed time
6. Multiple timers can run simultaneously for different matters

### Managing Matters
1. Go to the **Matters** tab
2. Click **"+ New Matter"** to create a matter with number, name, client, and default rate
3. Matters appear in autocomplete dropdowns throughout the app

---

## Customization

### Adding authentication
For production use at a firm, consider adding:
- [Clerk](https://clerk.com) or [Auth0](https://auth0.com) for authentication
- User-based data isolation in the database

### Exporting time records
Add an export endpoint to generate CSV/PDF invoices — the data model is ready for it.

### Custom AI prompts
Edit the prompts in `server/index.js` in the `/api/improve` and `/api/suggest` routes to match your firm's billing style guide.
