# AI Knowledge Base Assistant

Upload PDF, TXT and Markdown documents and ask questions about them. Answers come from the document and cite the excerpts they used.

## Live demo

- App: https://kb-assistant-web.onrender.com
- API health check: https://kb-assistant-api-dv3g.onrender.com/health

The API runs on Render's free plan and sleeps when idle, so the first request can take about a minute.

## Features

- Sign up and log in (bcrypt password hashing, JWT)
- Upload, list, search, filter, preview and delete documents (5 MB limit)
- Ask questions about a document, from the Documents page or the floating chat widget
- Answers rendered as Markdown with source citations
- Chat history with search and filters
- Dashboard with totals and recent activity
- Pagination, rate limiting, loading/empty/error states
- Responsive layout with a collapsible sidebar

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript, zod |
| Database | MongoDB (Mongoose) |
| AI | Google Gemini (answers and embeddings) |
| Tests | Vitest, Supertest |

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together.

## Run locally

You need Node.js 22.12 or newer, a MongoDB connection string and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
# Terminal 1: API
cd backend
npm install
cp .env.example .env   # then fill in the values
npm run dev

# Terminal 2: web app
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### Environment variables

Backend (`backend/.env`):

| Name | Required | Description |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB connection string. Percent-encode symbols in the password |
| `JWT_SECRET` | Yes | At least 32 random characters |
| `GEMINI_API_KEY` | Yes | Gemini API key |
| `CLIENT_URL` | No | Frontend address allowed by CORS (default `http://localhost:5173`) |
| `JWT_EXPIRES_IN` | No | Login lifetime (default `1d`) |
| `PORT` | No | Default `5000` |
| `TRUST_PROXY` | No | Number of proxies in front of the API (`1` on Render) |
| `GEMINI_MODEL` | No | Default `gemini-3.5-flash-lite` |
| `EMBEDDING_MODEL` | No | Default `gemini-embedding-2` |

Frontend: `VITE_API_URL` is the API address (default `http://localhost:5000`).

A variable already set in your terminal overrides the one in `.env`.

### Docker

Copy `.env.example` in the project root to `.env`, fill it in, then run `docker compose up --build` and open http://localhost:8080. The Compose file has been validated, but the images have not been built and run yet.

## Tests

```bash
cd backend
npm test
```

The tests replace the database and AI calls with stubs, so they need no credentials or network.

## API

Every route except `/signup`, `/login` and `/health` needs `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/signup` | Create an account |
| POST | `/login` | Log in |
| GET | `/me` | Current user |
| GET | `/documents` | List (`search`, `type`, `page`, `limit`) |
| POST | `/documents` | Upload (multipart field `file`) |
| GET | `/documents/:id` | One document with its text |
| DELETE | `/documents/:id` | Delete a document |
| POST | `/ask` | `{ "documentId", "question" }` |
| GET | `/history` | Past questions (`documentId`, `search`, `days`, `page`, `limit`) |
| GET | `/dashboard` | Totals and recent activity |
| GET | `/health` | Health check |

Errors always look like `{ "error": { "code": "...", "message": "..." } }`.

## Deployment (Render)

| Service | Type | Root | Build | Start / publish |
|---|---|---|---|---|
| API | Web Service (Node) | `backend` | `npm ci --include=dev && npm run build` | `npm start` |
| Web | Static Site | `frontend` | `npm ci --include=dev && npm run build` | `dist` |

- API variables: the backend variables above, with `CLIENT_URL` set to the web address and `TRUST_PROXY=1`
- Web variable: `VITE_API_URL` set to the API address
- Web rewrite rule: `/*` to `/index.html`
- Atlas IP Access List: `0.0.0.0/0`, because the free plan has no single fixed IP

## Limitations

- Scanned (image-only) PDFs are not supported.
- Each question is answered on its own; earlier messages are not sent to the model.
- Answers are not streamed.
- The token is kept in `localStorage`, which is simple but readable by injected scripts. An HttpOnly cookie would be safer.
- There is no password reset or token revocation.
