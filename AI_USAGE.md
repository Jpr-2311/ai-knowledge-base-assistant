# AI Usage

## Tools

- Claude (Anthropic), used through the Claude app

## How it was used

Claude did most of the implementation. I gave the requirements and direction, ran the app, set up the services and reported problems.

| Area | AI contribution |
|---|---|
| Planning | Read the assignment, proposed the stack, build order and extra features |
| Backend | Generated the API, models, AI pipeline and tests |
| Frontend | Generated the screens, sidebar and chat widget |
| Documentation | Drafted README, ARCHITECTURE and these notes |
| Setup and debugging | Guided MongoDB Atlas, Gemini and Render setup; helped diagnose errors |

## Example prompts

- "read the full assignment deatil and prepare a plan first"
  "start working only after i verify the plan"
- "the ui, use white bg and black for text, make it good and simple and user interactive"
- "Make the sidebar collapsible. Add clear icons beside navigation labels. Highlight the active page with a subtle background."

## Direction I gave

- Asked for a plan before any code.
- Rejected the first UI designs as too plain or flat.
- Added a floating chat widget while keeping the existing Ask button.
- Chose a black and white theme and the sidebar layout.

## What I modified
- Added a character counter to the question box in `AskPanel.tsx`.
- Added server uptime (in seconds) to the `/health` endpoint.
- Changed the question box hint text.


- Created the MongoDB Atlas cluster and database user, and managed the IP Access List.
- Created the Gemini API key and configured the environment variables.
- Fixed the database connection string after changing the password.
- Removed an old `GEMINI_API_KEY` from my system that was overriding `.env`.
- Deployed the API and the web app on Render and configured them.
- Gave UI feedback that led to the final design.

## Where the AI was wrong

- The chat panel crashed on open: a React effect returned the value of `scrollIntoView()`, which React treated as a cleanup function. A browser test caught it, and adding braces fixed it.
- The first answer model timed out in real use, so the default was changed to `gemini-3.5-flash-lite`.
- The dashboard overflowed on phone screens. It was fixed by letting the grid items shrink (`min-w-0`).
- Some early test stubs caused a false crash and had to be corrected.
- Early UI designs did not match what I wanted.

## How I verified correctness

- Ran the app locally: login, database connection, upload, a real answer with its source, and the dashboard.
- Tested the deployed app after release.
- Automated backend tests (run with `npm test`) use stubbed database and AI calls. Claude also ran type checks, builds and browser tests with stubs during development.
