# Irin AI

Irin AI is the personal assistant upgrade of the existing YOLO AI project. The goal is to preserve the working chat experience while adding OpenAI + Gemini collaboration, shared conversation context, and later a portable desktop app.

## Current baseline

- Static single-page chat UI in `index.html`
- Existing serverless chat endpoint in `api/chat.js`
- Gemini API integration through the `GEMINI_API_KEY` environment variable
- Browser-local chat history (localStorage)
- Chat search, new/delete chat, theme switching, Keyes/Cute personalities, and file attachments

## Upgrade direction

1. Preserve the existing UI and chat data format where practical.
2. Add provider adapters for OpenAI and Gemini.
3. Add an orchestrator with `openai`, `gemini`, and `both` modes.
4. In `both` mode, collect both model responses and synthesize a clearly attributed final answer.
5. Introduce opt-in persistent memory and cross-device sync only after authentication and storage are designed safely.
6. Keep API keys on the server. Never put secrets in frontend code or commit real `.env` files.

## Environment variables

Copy `.env.example` to your deployment provider's environment settings and add your own secret values:

- `GEMINI_API_KEY`
- `OPENAI_API_KEY` (needed when OpenAI support is implemented)

Do not commit real API keys.

## Deployment note

The current project layout uses a root `index.html` and an `api/` serverless function, which is compatible with a Vercel-style deployment. Confirm the connected deployment project and its environment variables before changing production settings.

## Project documents

- [Architecture and phased roadmap](docs/architecture.md)
