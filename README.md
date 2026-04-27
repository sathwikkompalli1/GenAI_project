# ConfigPilot AI

> **An intelligent, RAG-powered configuration assistant for network engineers.**  
> Upload your device configuration documents and get expert, context-aware answers in real time — sourced strictly from your own files.

---

## ✨ Features

- 🔐 **Firebase Authentication** — Secure Google Sign-In
- 📄 **Document Upload & Ingestion** — Upload PDF network configs; chunked and vector-embedded automatically
- 🤖 **RAG-Powered Chat** — Answers grounded in your uploaded documents only
- ⚡ **Streaming Responses** — Real-time SSE streaming via Groq LLM (`llama-3.3-70b-versatile`)
- 🎛️ **Response Modes** — Standard, Commands Only, Beginner, Expert
- 🔍 **Source Transparency** — Every answer cites the exact document chunk and page it came from
- 🗂️ **Device Filter** — Scope answers to Router, Switch, or Firewall contexts

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, Zustand |
| **Backend** | Python, FastAPI, Uvicorn |
| **LLM** | Groq (`llama-3.3-70b-versatile`) |
| **Vector Search** | FAISS (local index) + Sentence Transformers |
| **Database** | Supabase (PostgreSQL + pgvector) |
| **Auth** | Firebase Authentication + Firebase Admin SDK |

---

## 🚀 Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- A [Supabase](https://supabase.com/) project
- A [Firebase](https://firebase.google.com/) project with Google Auth enabled
- A [Groq](https://console.groq.com/) API key
- Firebase Admin SDK credentials JSON (from Firebase Console → Project Settings → Service Accounts)

---

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
```

---

### 2. Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS / Linux

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env
# Edit .env and fill in all required values

# Run the backend server
uvicorn main:app --reload
```

API will be live at `http://localhost:8000`  
Interactive docs at `http://localhost:8000/docs`

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and fill in Firebase config values

# Run the dev server
npm run dev
```

App will be live at `http://localhost:5173`

---

## ⚙️ Environment Variables

### `backend/.env`

```env
GROQ_API_KEY=your_groq_api_key
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
FIREBASE_CREDENTIALS_PATH=./firebase_admin_sdk.json
```

### `frontend/.env`

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

> ⚠️ **Never commit `.env` files or `firebase_admin_sdk.json`** — they are blocked by `.gitignore`.

---

## 📁 Project Structure

```
GenAI_project/
├── backend/
│   ├── api/                  # FastAPI route handlers (chat, documents, auth)
│   ├── rag/                  # RAG pipeline (chunker, embedder, retriever, rewriter)
│   ├── schemas/              # Pydantic request/response models
│   ├── services/             # Groq LLM client, Firebase Admin, Supabase client
│   ├── uploads/              # Temporary PDF upload directory (gitignored)
│   ├── faiss_indexes/        # FAISS vector indexes (gitignored, auto-rebuilt)
│   ├── config.py             # Central configuration loader
│   ├── main.py               # FastAPI app entry point
│   ├── requirements.txt
│   ├── .env.example
│   └── supabase_schema.sql   # Database schema for Supabase setup
│
└── frontend/
    ├── src/
    │   ├── components/       # Shared UI components (Navbar, UploadModal)
    │   ├── hooks/            # Custom React hooks (useAuth, useChat, useDocuments)
    │   ├── pages/            # Route-level pages (Chat, Documents, Login, About)
    │   ├── services/         # Firebase init, Axios API client
    │   └── store/            # Zustand global UI state
    ├── .env.example
    └── index.html
```

---

## 📜 License

MIT
