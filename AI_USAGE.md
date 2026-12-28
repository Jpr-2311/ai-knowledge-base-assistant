# AI Usage

## Tools
- Claude (Anthropic)

## How it was used
- Planning the build order and technology choices from the assignment PDF.
- Generating the initial project setup and authentication code (backend and frontend).

## Example prompts
- "read the full assignment detail and prepare a plan first"

## What I modified

## Where the AI was wrong

- The first version of the chat panel crashed on open: a React effect returned the value of `scrollIntoView()`, which React treated as a cleanup function. A browser test caught it, and adding braces to the effect fixed it.

## How I verified correctness
