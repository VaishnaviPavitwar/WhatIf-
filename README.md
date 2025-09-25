## What If? A Timeline Simulator Agent

Conversational agent for exploring alternate historical timelines. The backend (FastAPI) orchestrates a ReAct-style research agent powered by LangChain and an on-device LLM served via Ollama. The frontend (Vite + React + Tailwind) provides a chat UI with a history sidebar backed by SQLite.

### Key Features
- Conversational “What if…?” simulator that researches and composes alternate timelines
- ReAct agent with tools:
  - Database Search: surfaces previously saved timelines
  - Web Search: DuckDuckGo for quick fact lookups
- Streaming responses over HTTP for a responsive UX
- Persists simulations in SQLite and lists them via API
- Local-first LLM via Ollama using `codellama:7b-instruct`

### Tech Stack
- Backend: FastAPI, LangChain, Ollama client, SQLAlchemy, SQLite
- Frontend: React 19, Vite, TailwindCSS
- Model/runtime: Ollama + CodeLlama 7B Instruct

---

## Prerequisites
- Windows 10/11 (PowerShell) – commands below are Windows-focused; adapt as needed on macOS/Linux
- Python 3.11 (recommended to match `backend/venv` interpreter)
- Node.js ≥ 18 (for Vite/React)
- Git (optional but recommended)
- Ollama (for running `codellama:7b-instruct` locally)

Helpful downloads:
- Python: https://www.python.org/downloads/
- Node.js: https://nodejs.org/en/download/
- Ollama: https://ollama.com/download

---

## Project Layout
```
history_agent/
  backend/
    main.py            # FastAPI app + LangChain ReAct agent (Ollama LLM)
    database.py        # SQLite engine/session
    models.py          # SQLAlchemy models
    schemas.py         # Pydantic schemas
    requirements.txt   # Python deps
    venv/              # (created locally) Python virtual environment
  frontend/
    src/               # React app
    package.json
  simulations.db       # SQLite database (auto-created)
```

---

## 1) Backend Setup (create venv inside `backend/` and run)

From a PowerShell terminal:

```powershell
cd C:\Users\anmol\Downloads\history_agent\backend

# Create a Python 3.11 virtual environment inside backend/venv
py -3.11 -m venv venv

# Activate the venv (PowerShell)
.\venv\Scripts\Activate.ps1

# Upgrade pip (optional but recommended)
python -m pip install --upgrade pip

# 2) Install backend requirements
pip install -r requirements.txt

# 3) Run the backend API (FastAPI + Uvicorn)
uvicorn backend.main:app --reload --reload-dir backend --host 127.0.0.1 --port 8000
```

Notes
- The database file `simulations.db` is created in the project root when running from the repository root. If you launch `uvicorn` while the working directory is `backend/`, it will create `backend/simulations.db`. To match the repo (root-level DB), run from the repo root or leave as-is and use the generated path.
- CORS allows `http://localhost:5173` by default for the frontend.

API Docs
- Swagger UI: http://127.0.0.1:8000/docs
- Redoc: http://127.0.0.1:8000/redoc

Core Endpoints
- POST `/simulate` – body: `{ "scenario": "What if …" }` – streams text output
- POST `/reset` – clears in-memory conversation history
- GET `/simulations` – list saved timelines

Example (PowerShell) to test `/simulate`:
```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8000/simulate -Method Post -Body '{"scenario":"What if the Library of Alexandria never burned?"}' -ContentType 'application/json'
```

---

## 2) Frontend Setup and Run

In a new terminal:

```powershell
cd C:\Users\anmol\Downloads\history_agent\frontend
npm install

# Option A: Run only the frontend (assumes backend already running)
npm run dev

# Option B (recommended): Start frontend + backend together
# Ensure you've already created `backend/venv` and installed requirements
npm run start
```

What `npm run start` does
- Runs Vite dev server on `http://localhost:5173`
- Launches the backend via the virtual environment’s `uvicorn` command

If you see an error about `uvicorn` not found, verify you created and activated `backend/venv` and installed requirements.

---

## 3) Model Setup: CodeLlama 7B Instruct via Ollama

Why CodeLlama 7B Instruct?
- Strong instruction-following tuned on code + helpful reasoning; good at tool calling formats like ReAct
- Small enough to run locally on many machines (CPU-only works but is slower; GPU-accelerated is faster)
- Open and easy to distribute for local development with Ollama

Install Ollama (Windows)
1. Download and install from the official site: https://ollama.com/download
2. After install, Ollama runs a local service at `http://localhost:11434`.

Pull the model and test it:
```powershell
# Pull the instruct-tuned 7B variant
ollama pull codellama:7b-instruct

# Quick interactive test
ollama run codellama:7b-instruct "Explain the significance of the Magna Carta in two sentences."
```

How the backend uses it
- The app creates an Ollama LLM in `backend/main.py`:
  - `OllamaLLM(model="codellama:7b-instruct")`
- LangChain then runs a ReAct agent that can call:
  - Database Search (SQLite)
  - Web Search (DuckDuckGo)

Troubleshooting (Ollama)
- Service not running: Restart Ollama app or run `ollama serve` in a terminal
- Model missing: run `ollama pull codellama:7b-instruct`
- Slow on CPU: prefer GPU if available; close other heavy apps; consider a smaller model
- Port conflicts: Ollama defaults to 11434; change via env var `OLLAMA_HOST` if needed

Performance Tips
- Ensure you have enough RAM/VRAM; 7B quantized typically fits in ~4–6 GB
- Keep other memory-heavy apps closed when running the model locally

---

## 4) End-to-End Smoke Test
1. Confirm Ollama is running and the model is pulled:
   ```powershell
   ollama list
   ollama run codellama:7b-instruct "Hello"
   ```
2. Start the backend (see Section 1). Ensure http://127.0.0.1:8000/docs loads.
3. Start the frontend (see Section 2). Open http://localhost:5173.
4. Ask a “What if …?” question in the UI. You should see streaming output.
5. View saved timelines via `GET /simulations` in Swagger UI.

---

## 5) Configuration & Environment
- `.env` not required by default; `python-dotenv` is installed if you wish to add env-driven settings later
- CORS is configured for `http://localhost:5173` and `http://127.0.0.1:5173`
- SQLite database file: `simulations.db` (path depends on your working dir when starting the server)

Changing the Model
- You can switch models by editing `backend/main.py` and changing:
  - `OllamaLLM(model="codellama:7b-instruct")`
- After editing, restart the backend.

---

## 6) Common Issues
- Backend cannot import packages
  - Ensure `backend/venv` is activated and `pip install -r requirements.txt` completed
- `uvicorn` not recognized
  - Activate venv: `.\venv\Scripts\Activate.ps1` (PowerShell) or use the full path shown in `frontend/package.json`
- CORS errors in browser
  - Ensure you are using `http://localhost:5173` and the backend is on `http://127.0.0.1:8000`
- Ollama connection errors
  - Make sure the Ollama service is running, model pulled, and firewall allows local connections

---

## 7) Useful Commands (quick reference)

Backend
```powershell
cd backend
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --reload --reload-dir backend --host 127.0.0.1 --port 8000
```

Frontend
```powershell
cd frontend
npm install
npm run dev
# or
npm run start   # runs frontend + backend together (requires backend venv set up)
```

Ollama + Model
```powershell
ollama pull codellama:7b-instruct
ollama run codellama:7b-instruct "Test prompt"
```

---

## 8) License and Credits
- Large Language Model served locally by Ollama
- CodeLlama is a family of LLMs released by Meta; check the model card and license terms when distributing


