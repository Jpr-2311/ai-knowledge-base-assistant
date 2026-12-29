# Architecture

## Overview

```
React app  --HTTPS + JWT-->  Express API  -->  MongoDB Atlas
(static site)                     |
                                  +-------->  Gemini API
```

The browser never talks to the database or Gemini directly, so both secrets stay on the server.

## Backend layout (`backend/src`)

| Folder | Responsibility |
|---|---|
| `config` | Validates environment variables at startup |
| `routes` | Input validation and request handling |
| `middleware` | Token check and the central error handler |
| `services` | Text extraction, chunking, Gemini calls, retrieval |
| `models` | Mongoose schemas |
| `utils` | Small helpers |

`app.ts` builds the Express app and `server.ts` connects to the database and listens. Keeping them apart lets the tests load the app without opening a port.

## Frontend layout (`frontend/src`)

| Folder | Responsibility |
|---|---|
| `api` | One function for all requests; adds the token and normalises errors |
| `auth` | Login state shared through React context |
| `pages` | Login/signup, dashboard, history |
| `components` | Layout and sidebar, documents, ask panel, chat widget, route guard |
| `hooks` | `useConversation`, shared by the ask panel and the widget |

## Data model

| Collection | Main fields | Notes |
|---|---|---|
| users | name, email (unique), passwordHash | Hash is excluded from queries by default |
| documents | owner, name, type, size, pageCount, charCount, text | Indexed by owner and date |
| chunks | document, owner, index, text, embedding | Unique on document + index |
| conversations | user, document, documentName, question, answer, sources | Indexed by user and date |

Only the extracted text is stored, not the original file. Deleting a document also deletes its chunks. Its conversations are kept, which is why `documentName` is copied onto them.

## Question answering

1. Check that the document belongs to the user.
2. On the first question only, split the text into pieces of up to 1,200 characters with a 200-character overlap, embed them (768 dimensions) and store them.
3. Embed the question.
4. Compare it with each chunk by cosine similarity and take the best 5.
5. Send those excerpts and the question to Gemini.
6. Save the question, answer and the excerpts the answer cites.

## Security

- Passwords are hashed with bcrypt (cost 12). Login gives the same message for an unknown email and a wrong password.
- Every document and history query filters by the user id from the token.
- Request bodies and queries are validated with zod. Search text is escaped before it is used as a regular expression.
- Uploads are limited to 5 MB and three file types, and the content is checked as well as the extension.
- Signup and login are limited to 20 requests per 15 minutes, questions to 10 per minute per user.
- The system prompt tells the model to treat document text as data, not instructions. This lowers the risk of prompt injection but does not remove it.
- CORS allows only the frontend address, and Helmet sets security headers.

## Decisions and trade-offs

| Decision | Why | Cost |
|---|---|---|
| Similarity computed in Node | No extra service or index to set up; documents are small | Would not scale to large collections; Atlas Vector Search is the next step |
| Index on first question | Uploads keep working when the AI service is down | The first question is slower |
| Store text, not files | No file storage needed | The original cannot be downloaded |
| Files processed in memory | Nothing is written to disk | Needs the 5 MB limit |
| Token in `localStorage` | Simple across two domains | Exposed if a script is injected |
| Rate limits in memory | No Redis needed | Reset on restart and not shared between instances |
