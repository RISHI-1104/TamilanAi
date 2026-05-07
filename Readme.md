TamilanAI — தமிழ் குரல் உதவியாளர்

A browser-based Tamil voice assistant powered by Google Gemini 2.0 Flash. Speak Tamil, get Tamil answers, hear Tamil replies — zero backend, zero cost.

Show Image

Features

Voice Input — Speak Tamil using your microphone (Web Speech API, ta-IN locale)
AI Replies in Tamil — Powered by Gemini 2.0 Flash with a Tamil-only system prompt
Voice Output — Responses are read aloud using browser SpeechSynthesis (ta-IN)
Multi-turn Conversation — Remembers context across the session (up to 20 messages)
Text Fallback — Type in Tamil or English if mic is unavailable
Tamil / English Toggle — Switch language mode mid-session
Live Waveform — Real-time audio visualizer while you speak
Dark / Light Mode — Toggle between themes
Copy Response — One-click copy of the last AI reply
Animated Background — Subtle particle canvas for ambient depth
100% Free — No backend, no server costs, runs entirely in the browser


Tech Stack
LayerTechnologySpeech-to-TextWeb Speech API (SpeechRecognition, ta-IN)AI / NLPGoogle Gemini 2.0 Flash (REST API)Text-to-SpeechWeb Speech Synthesis API (SpeechSynthesisUtterance)Audio VisualizerWeb Audio API + CanvasFrontendVanilla HTML5 + CSS3 + JavaScript (ES6+)FontsLora · Noto Sans Tamil · Space Mono (Google Fonts)HostingVercel (free tier)

Getting Started
1. Clone the repo
bashgit clone https://github.com/YOUR_USERNAME/TamilanAI.git
cd TamilanAI
2. Get your free Gemini API key

Go to Google AI Studio
Sign in → Get API Key → Create API key
Copy the key

3. Add your API key
Open app.js and replace on line 9:
jsconst CONFIG = {
  GEMINI_API_KEY: 'YOUR_GEMINI_API_KEY',  // ← paste here
  ...
};

Important: Never commit your real API key to a public repo.
For production deployment, use Vercel environment variables (see Deploy section below).

4. Open in browser
bash# Option A: Just open the file
open index.html

# Option B: Use VS Code Live Server extension (recommended)
# Right-click index.html → Open with Live Server

Note: Speech recognition requires Chrome or Edge. Safari has partial support.


Deployment (Free — Vercel)
Step 1 — Push to GitHub
bash# Create a .gitignore to protect your key if using config approach
echo "config.js" > .gitignore

git init
git add .
git commit -m "feat: initial TamilanAI release"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/TamilanAI.git
git push -u origin main
Step 2 — Deploy on Vercel

Go to vercel.com → Import Project
Connect your GitHub repo
Go to Settings → Environment Variables
Add: GEMINI_API_KEY = your_actual_key
Update app.js to read from env (for production builds)
Click Deploy → Done!

Your live URL: https://tamilan-ai.vercel.app

Usage Guide
ActionHowStart voice inputClick the mic button (பேசு)Stop recordingClick mic again (நிறுத்து)Type a messageUse the text input boxSwitch to EnglishClick the தமிழ் / English toggleStop AI speakingClick the Stop buttonCopy last replyClick the Copy buttonClear conversationClick the trash iconToggle dark/lightClick the sun icon

Browser Compatibility
BrowserVoice InputVoice OutputChrome (desktop)✅ Full support✅ Tamil voiceEdge✅ Full support✅ Tamil voiceFirefox❌ Not supported⚠️ LimitedSafari (iOS)⚠️ Partial✅ Tamil voiceChrome (Android)✅ Full support✅ Tamil voice

Project Structure
TamilanAI/
├── index.html    ← App shell and UI structure
├── style.css     ← Full styling (dark/light theme, animations)
├── app.js        ← All logic: speech, AI, audio, controls
└── README.md     ← This file

How It Works
User speaks Tamil
      ↓
SpeechRecognition API (ta-IN)
captures + transcribes audio
      ↓
Transcript sent to Gemini 2.0 Flash
with Tamil system prompt + conversation history
      ↓
Gemini returns Tamil text reply
      ↓
SpeechSynthesisUtterance (ta-IN)
reads reply aloud
      ↓
Reply displayed in chat bubble

Future Improvements

 Persistent conversation history (localStorage)
 Export chat as PDF
 Custom voice speed/pitch settings
 Offline mode with a local model (Gemma via WebGPU)
 PWA support — install as app
 Multi-language support (Telugu, Malayalam)
 Pronunciation mode — learn Tamil words


License
MIT License — free to use, modify, and distribute.

Author
Built by Rishi — itzrishi.me

"Technology should speak your language."