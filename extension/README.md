# CyberShield Chrome Extension (Manifest V3)

Standalone Chrome Extension package inside `extension/` that operates CyberShield's features without modifying the main Next.js application.

## Features Included

1. **Real-Time Browser Tab Guard (`background.js` + `warning.html`)**
   - Inspects navigations (`chrome.webNavigation.onBeforeNavigate`) before pages load.
   - Blocks High-Risk (and optional Medium-Risk strict mode) sites with a full-screen CyberShield Active Threat Block interstitial (`warning.html`), toolbar risk badges (`OK`, `WARN`, `HIGH`), and 15-minute bypass / trusted domain allowlist controls.
   - Logs intercept events (`warned`, `returned_to_safety`, `bypassed`) to `POST /api/browser-events` when signed in.

2. **All 6 Scanners in the Popup (`popup.html` / `popup.js`)**
   - **URL / Website** (`/api/scans/url`, plus 1-click **Use Current Tab** and offline local heuristic fallback)
   - **QR Code / Image** (client-side `jsQR` decode from uploaded image or image URL -> `/api/scans/image`)
   - **Email** (`/api/scans/email`)
   - **WhatsApp / Message** (`/api/scans/whatsapp`)
   - **File** (client SHA-256 preview + `FormData` upload to `/api/scans/file`)
   - **Video** (`/api/scans/video`)

3. **Right-Click Context Menus**
   - Right-click any link → **Scan link with CyberShield**
   - Right-click any image / QR code → **Scan QR / Image with CyberShield**
   - Highlight suspicious text → **Check selected text for scams (CyberShield)** or **Ask CyberShield AI about this**

4. **Embedded Multi-Provider AI Chatbot & Account Sync**
   - Calls `/api/chat` with optional BYOK provider settings (Gemini, Groq, OpenAI, OpenRouter, Claude, Custom, or Built-in Guide).
   - Sign in on the **Account** tab to sync all scans and telemetry directly with `https://cyber-shield-steel.vercel.app` (or `http://localhost:3000`) and PostgreSQL.

## Install in Chrome (Load Unpacked)

1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select `e:\CyberShield\extension`.
4. Pin **CyberShield — AI Threat Guard & Multi-Scanner** to the Chrome toolbar.
5. Open the **Account** tab inside the extension to switch between `https://cyber-shield-steel.vercel.app` and `http://localhost:3000` or sign in to your CyberShield account.
