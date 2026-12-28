# AI Knowledge Base Assistant

Upload PDF, TXT and Markdown documents and ask questions about them.

## Run locally

Requires Node.js 22.12 or newer and a MongoDB connection string.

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
