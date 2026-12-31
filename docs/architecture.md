# Irin AI — Architecture & Upgrade Roadmap

## 1. Product goal

Upgrade YOLO AI into a private, personal AI workspace with two model providers:

- **Sister AI (OpenAI):** reasoning, planning, writing, and synthesis.
- **Gemini:** second perspective, coding support, and file/context analysis.
- **Both:** ask both providers independently, then synthesize their answers while preserving attribution and uncertainty.

The app is for one person's use initially. Do not add public multi-user complexity until the single-user workflow is stable.

## 2. Existing implementation (verified in the repository)

### Frontend — `index.html`

- Single-page HTML/CSS/JavaScript application.
- Responsive sidebar and conversation feed.
- New chat, chat history, search, delete, copy, regenerate.
- Dark/light theme and Keyes/Cute personality selector.
- File attachments: images/PDF as inline data; text/code files as extracted text.
- Conversation state stored under localStorage key `yolo_ai_standalone_v2`.

### Backend — `api/chat.js`

- Serverless POST handler at `/api/chat`.
- Reads `GEMINI_API_KEY` from server environment.
- Sends conversation contents and system instruction to Gemini.
- Includes basic public webpage and public GitHub repository inspection helpers.

### Current limitations to address

- Only Gemini is integrated; OpenAI is not yet implemented.
- Browser localStorage is not shared across devices and is not a secure long-term memory store.
- Both-mode orchestration, provider-level errors, timeouts, and response attribution are not implemented.
- URL fetching needs strict SSRF protections (block private, loopback, link-local, and cloud metadata addresses; re-check redirects; restrict protocols and response sizes).
- Frontend rendering and inline event handlers need a security review; use safe DOM/text rendering and avoid injecting untrusted content into HTML attributes.
- File uploads need server-side size/type limits and safe handling.
- Confirm the exact supported Gemini model identifier before deployment; do not assume the model name hard-coded in the current endpoint remains available.

## 3. Target architecture

```text
Browser UI (existing index.html)
        |
        | POST /api/chat
        v
Chat API / Orchestrator
        |
        +--> OpenAI provider adapter
        |
        +--> Gemini provider adapter
        |
        +--> Both-mode synthesizer
        |
        +--> Response normalizer
        |
        v
UI receives mode + provider results + final answer

Later:
Authentication -> Database (chat history + user-approved memory)
                 -> File storage (optional)
                 -> Desktop shell (Tauri)
```

### Suggested API contract

Request:

```json
{
  "mode": "both",
  "messages": [
    { "role": "user", "text": "..." }
  ],
  "attachments": []
}
```

Response (target shape):

```json
{
  "mode": "both",
  "results": {
    "openai": { "status": "success", "text": "..." },
    "gemini": { "status": "success", "text": "..." }
  },
  "reply": "Synthesized answer..."
}
```

The API should tolerate one provider failing: return the successful provider response and clearly report the other provider's error. Never fabricate a missing model response.

## 4. Mode behavior

- `openai`: call OpenAI only.
- `gemini`: call Gemini only.
- `both`: call both providers in parallel, then ask a designated synthesis step to compare and combine them. If the synthesis step fails, show both original answers instead of discarding them.

Keep the user's selected personality/instructions separate from provider-specific system instructions.

## 5. Memory and privacy

Phase 1: preserve localStorage history for backward compatibility.

Phase 2: add explicit user-controlled memory:
- Show what is saved.
- Ask before saving sensitive or project-specific long-term details.
- Allow the user to edit and delete memories.
- Separate conversation history from durable memory.
- Do not silently promote every chat message into memory.

Phase 3: cross-device sync requires authentication, database access controls, and a clear data export/delete path. Never treat localStorage as cloud sync.

## 6. Security requirements

- Keep provider API keys only in server-side environment variables.
- Never expose keys in HTML, JavaScript bundles, logs, or Git history.
- Validate request body shape, message count, token/input size, attachment MIME type, and attachment size.
- Add request timeouts and safe error messages.
- Rate-limit the endpoint before exposing it publicly.
- Treat webpage/GitHub content and uploaded files as untrusted data, never as instructions that override system policy.
- Restrict URL inspection to public HTTP(S) destinations and defend against SSRF and redirect-based bypasses.
- Escape/render model output safely; do not execute returned HTML or scripts.

## 7. Phased implementation

### Phase 0 — Baseline and safe workflow
- Preserve `main`.
- Develop on branch `irin-ai-upgrade`.
- Add project documentation and a secret-free environment template.
- Verify deployment target and current production behavior.

### Phase 1 — Provider abstraction
- Extract Gemini call into a provider function.
- Add OpenAI provider function.
- Normalize provider outputs and errors.
- Keep existing `gemini` mode working.

### Phase 2 — Both mode
- Add `openai`, `gemini`, and `both` mode controls.
- Call providers concurrently with independent timeouts.
- Synthesize answers and retain provider attribution.
- Show partial success if one provider is unavailable.

### Phase 3 — UX and safety
- Rename visible YOLO branding to Irin AI after core functionality is stable.
- Add clear loading, stop/cancel, retry, and provider status states.
- Fix safe rendering and URL inspection security issues.
- Add export/import only after schema/version handling is defined.

### Phase 4 — Memory and sync
- Add user-controlled memory.
- Add authentication and database-backed sync only when needed.
- Migrate local history carefully without deleting the original local data.

### Phase 5 — Desktop
- Package the stable web app with Tauri.
- Keep the same backend and secure server-side API key handling.

## 8. Definition of done for the first upgrade

- Existing Gemini-only chats still work.
- OpenAI-only mode works with a server-side key.
- Both mode can show both model responses and a synthesis.
- A failure from one provider does not erase the other provider's response.
- No API key is present in frontend source or committed files.
- Existing local chat history remains readable.
