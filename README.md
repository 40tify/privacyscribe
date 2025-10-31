# PrivacyScribe

PrivacyScribe is a Chrome extension that brings an on-device writing assistant to Gmail, Google Docs, and any standards-compliant rich text surface. All intelligence is powered by Chrome's built-in Gemini Nano APIs to keep sensitive content local.

## Prerequisites

- Chrome Canary 130+ (or any channel with the built-in AI preview enabled)
- Chrome Built-in AI Early Preview access and the following chrome://flags enabled:
  - `chrome://flags/#prompt-api-for-gemini-nano`
  - `chrome://flags/#text-summarizer-api`
  - `chrome://flags/#ai-writer-api`
- Downloaded Gemini Nano models (the extension triggers downloads when needed)

## Getting Started

1. Clone or download this repo.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Use **Load unpacked** and select the `privacyscribe` folder.
4. Pin PrivacyScribe for quick access.

## Features

- Floating toolbar and context menu for quick actions (Write, Rewrite, Check, Translate, Summarize)
- Side panel for settings, professional modes, and template selection (Healthcare, Legal, Education, General)
- On-device AI integrations:
  - Prompt API with multimodal-ready pipeline
  - Writer, Rewriter, Proofreader, Translator (with detection), Summarizer APIs
- Privacy indicator showing on-device status and offline readiness
- Accessibility-friendly UI (keyboard navigation, high-contrast styles, reduced motion awareness)
- Local settings storage with export/import utilities

## Architecture

- `background/service-worker.js` orchestrates context menus, messaging, and AI calls.
- `content/content-script.js` and `content/injected-ui.js` handle page integration, toolbar placement, and user interaction.
- `ai/` modules wrap each Chrome AI API with feature detection, streaming support, and structured prompts.
- `templates/` provide profession-aware prompts used across writer/rewriter/summarizer flows.
- `ui/` contains Web Component-style classes for the floating toolbar and privacy badge.
- `sidepanel/` delivers a control hub for modes, templates, and privacy options.

## Privacy and Security

- All AI processing is performed via Chrome's on-device Gemini Nano runtime—no cloud calls.
- The extension never sends content to external servers.
- Settings are stored with `chrome.storage.local` and can be wiped/reset at any time.
- A persistent badge communicates the local-only processing state; failures trigger badge warnings.

## Testing Checklist

- Gmail compose window: select text and run each toolbar action
- Google Docs: verify floating toolbar placement and content replacement
- Generic `<textarea>` fields: confirm injection and rewrite flows
- Offline mode: ensure toolbar still loads; actions show availability errors when models are missing
- Side panel: switch professional modes and confirm templates update

## Known Limitations

- Streaming callbacks depend on Chrome Canary implementations and may fall back to non-streaming replies.
- Multimodal prompts are scaffolded but require Chrome's image-capable APIs when available.
- Chrome's built-in AI APIs evolve quickly; confirm flag names and capabilities against the latest documentation.

## Future Enhancements

- In-browser analytics of model download status
- Custom template authoring and sharing
- Per-application privacy policies and audit trails

---

Built with care to support privacy-critical professionals working directly on-device.
