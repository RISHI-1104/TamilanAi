/* ============================================================
   TamilanAI — app.js
   Replace YOUR_GEMINI_API_KEY below with your actual key
   ============================================================ */

const CONFIG = {
  GROQ_API_KEY: 'YOUR_GROQ_API_KEY', // Get free key from https://console.groq.com
  MODEL: 'llama-3.3-70b-versatile',
  MAX_HISTORY: 20,
};

const API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const SYSTEM_PROMPT_TAMIL = `You are TamilanAI, a helpful and friendly voice assistant who speaks fluent Tamil. 
Always reply in Tamil script (தமிழ்). Keep replies concise (2-4 sentences) and conversational.
If the user asks a complex question, answer clearly in Tamil. Never switch to English unless explicitly asked.
You are proud to be a Tamil AI assistant.`;

const SYSTEM_PROMPT_ENGLISH = `You are TamilanAI, a helpful and friendly voice assistant. 
Reply in clear, concise English. Keep replies short and conversational (2-4 sentences).`;

/* ── STATE ────────────────────────────────── */
let isRecording    = false;
let isSpeaking     = false;
let currentLang    = 'tamil';   // 'tamil' | 'english'
let conversationHistory = [];
let lastAIResponse = '';
let audioCtx       = null;
let analyser       = null;
let waveAnimId     = null;
let mediaStream    = null;

/* ── DOM REFS ────────────────────────────── */
const chatArea      = document.getElementById('chatArea');
const emptyState    = document.getElementById('emptyState');
const statusDot     = document.getElementById('statusDot');
const statusText    = document.getElementById('statusText');
const micBtn        = document.getElementById('micBtn');
const micLabel      = document.getElementById('micLabel');
const langToggle    = document.getElementById('langToggle');
const langLabel     = document.getElementById('langLabel');
const themeToggle   = document.getElementById('themeToggle');
const clearBtn      = document.getElementById('clearBtn');
const stopSpeakBtn  = document.getElementById('stopSpeakBtn');
const copyBtn       = document.getElementById('copyBtn');
const textInput     = document.getElementById('textInput');
const sendBtn       = document.getElementById('sendBtn');
const waveformArea  = document.getElementById('waveformArea');
const waveCanvas    = document.getElementById('waveCanvas');
const bgCanvas      = document.getElementById('bgCanvas');

/* ── SPEECH RECOGNITION SETUP ─────────────── */
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

function initRecognition() {
  if (!SpeechRecognition) {
    setStatus('Speech recognition not supported in this browser. Use Chrome.', 'error');
    micBtn.disabled = true;
    return;
  }
  recognition = new SpeechRecognition();
  recognition.continuous    = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.lang = currentLang === 'tamil' ? 'ta-IN' : 'en-IN';

  recognition.onstart = () => {
    isRecording = true;
    micBtn.classList.add('recording');
    micLabel.textContent = 'நிறுத்து';
    setStatus('Listening... speak now', 'listening');
    waveformArea.classList.add('active');
    startWaveform();
  };

  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript   = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const t = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTranscript += t;
      else interimTranscript += t;
    }
    if (finalTranscript) handleUserInput(finalTranscript);
  };

  recognition.onerror = (event) => {
    console.error('Speech recognition error:', event.error);
    const msgs = {
      'no-speech':          'No speech detected. Try again.',
      'audio-capture':      'Microphone not found.',
      'not-allowed':        'Microphone permission denied.',
      'network':            'Network error. Check connection.',
    };
    setStatus(msgs[event.error] || `Error: ${event.error}`, 'ready');
    stopRecording();
  };

  recognition.onend = () => stopRecording();
}

function stopRecording() {
  isRecording = false;
  micBtn.classList.remove('recording');
  micLabel.textContent = currentLang === 'tamil' ? 'பேசு' : 'Speak';
  waveformArea.classList.remove('active');
  stopWaveform();
  if (!isSpeaking) setStatus('Ready', 'ready');
}

/* ── MIC BUTTON ─────────────────────────── */
micBtn.addEventListener('click', () => {
  if (!recognition) { initRecognition(); }
  if (isRecording) {
    recognition.stop();
  } else {
    recognition.lang = currentLang === 'tamil' ? 'ta-IN' : 'en-IN';
    try { recognition.start(); }
    catch (e) { console.warn('Recognition already running'); }
  }
});

/* ── TEXT INPUT ─────────────────────────── */
sendBtn.addEventListener('click', () => {
  const val = textInput.value.trim();
  if (val) { handleUserInput(val); textInput.value = ''; }
});

textInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    const val = textInput.value.trim();
    if (val) { handleUserInput(val); textInput.value = ''; }
  }
});

/* ── MAIN FLOW ───────────────────────────── */
async function handleUserInput(text) {
  // Remove empty state
  if (emptyState) emptyState.remove();

  // Add user message
  addMessage('user', text);

  // Show typing indicator
  const typingEl = addTypingIndicator();

  setStatus('Thinking...', 'thinking');
  stopCurrentSpeech();

  try {
    const reply = await callGemini(text);
    typingEl.remove();
    lastAIResponse = reply;
    addMessage('ai', reply);
    setStatus('Speaking...', 'speaking');
    speakText(reply);
  } catch (err) {
    typingEl.remove();
    const errMsg = `மன்னிக்கவும், ஒரு பிழை ஏற்பட்டது. (${err.message})`;
    addMessage('ai', errMsg);
    setStatus('Error — try again', 'ready');
    console.error('Gemini error:', err);
  }
}

/* ── GROQ API CALL ─────────────────────── */
async function callGemini(userText) {
  conversationHistory.push({ role: 'user', content: userText });

  if (conversationHistory.length > CONFIG.MAX_HISTORY)
    conversationHistory = conversationHistory.slice(-CONFIG.MAX_HISTORY);

  const systemPrompt = currentLang === 'tamil' ? SYSTEM_PROMPT_TAMIL : SYSTEM_PROMPT_ENGLISH;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: CONFIG.MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory
      ],
      max_tokens: 300,
      temperature: 0.8
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  const replyText = data.choices[0].message.content;

  conversationHistory.push({ role: 'assistant', content: replyText });
  return replyText;
}

/* ── SPEECH SYNTHESIS ────────────────────── */
function speakText(text) {
  stopCurrentSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang  = currentLang === 'tamil' ? 'ta-IN' : 'en-IN';
  utterance.rate  = 0.9;
  utterance.pitch = 1.0;

  // Prefer Tamil voice if available
  const voices = window.speechSynthesis.getVoices();
  const langCode = currentLang === 'tamil' ? 'ta' : 'en';
  const preferred = voices.find(v => v.lang.startsWith(langCode));
  if (preferred) utterance.voice = preferred;

  utterance.onstart = () => { isSpeaking = true; };
  utterance.onend   = () => { isSpeaking = false; setStatus('Ready', 'ready'); };
  utterance.onerror = () => { isSpeaking = false; setStatus('Ready', 'ready'); };

  window.speechSynthesis.speak(utterance);
}

function stopCurrentSpeech() {
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    isSpeaking = false;
  }
}

stopSpeakBtn.addEventListener('click', () => {
  stopCurrentSpeech();
  setStatus('Ready', 'ready');
});

/* ── CHAT UI HELPERS ─────────────────────── */
function addMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${role}`;

  const label = document.createElement('div');
  label.className = `msg-label ${role}-label`;
  label.textContent = role === 'user'
    ? (currentLang === 'tamil' ? 'நீங்கள்' : 'You')
    : 'TamilanAI';

  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;

  wrap.appendChild(label);
  wrap.appendChild(bubble);
  chatArea.appendChild(wrap);
  chatArea.scrollTop = chatArea.scrollHeight;
  return wrap;
}

function addTypingIndicator() {
  const wrap = document.createElement('div');
  wrap.className = 'msg ai';

  const label = document.createElement('div');
  label.className = 'msg-label ai-label';
  label.textContent = 'TamilanAI';

  const indicator = document.createElement('div');
  indicator.className = 'typing-indicator';
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('div');
    dot.className = 'typing-dot';
    indicator.appendChild(dot);
  }

  wrap.appendChild(label);
  wrap.appendChild(indicator);
  chatArea.appendChild(wrap);
  chatArea.scrollTop = chatArea.scrollHeight;
  return wrap;
}

/* ── STATUS HELPER ──────────────────────── */
function setStatus(msg, state) {
  statusText.textContent = msg;
  statusDot.className = 'status-dot ' + (state || '');
}

/* ── CONTROLS ───────────────────────────── */
langToggle.addEventListener('click', () => {
  currentLang = currentLang === 'tamil' ? 'english' : 'tamil';
  langLabel.textContent = currentLang === 'tamil' ? 'தமிழ்' : 'English';
  micLabel.textContent  = currentLang === 'tamil' ? 'பேசு'  : 'Speak';
  if (recognition) recognition.lang = currentLang === 'tamil' ? 'ta-IN' : 'en-IN';
  setStatus(`Switched to ${currentLang === 'tamil' ? 'Tamil' : 'English'} mode`, 'ready');
});

themeToggle.addEventListener('click', () => {
  const isDark = !document.documentElement.hasAttribute('data-theme');
  document.documentElement.setAttribute('data-theme', isDark ? 'light' : '');
  if (!isDark) document.documentElement.removeAttribute('data-theme');
});

clearBtn.addEventListener('click', () => {
  conversationHistory = [];
  lastAIResponse = '';
  chatArea.innerHTML = '';
  const empty = document.createElement('div');
  empty.className = 'empty-state';
  empty.id = 'emptyState';
  empty.innerHTML = `
    <div class="empty-icon">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="22" stroke="var(--accent)" stroke-width="1" stroke-dasharray="4 4"/>
        <path d="M15 24 Q19 16 24 24 Q29 32 33 24" stroke="var(--accent)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="24" cy="24" r="3" fill="var(--accent)" opacity="0.6"/>
      </svg>
    </div>
    <p class="empty-title">பேசுங்கள்</p>
    <p class="empty-sub">Press the mic button below and start speaking in Tamil</p>
  `;
  chatArea.appendChild(empty);
  setStatus('Conversation cleared', 'ready');
});

copyBtn.addEventListener('click', () => {
  if (!lastAIResponse) return;
  navigator.clipboard.writeText(lastAIResponse).then(() => {
    copyBtn.classList.add('success');
    const span = copyBtn.querySelector('span');
    const prev = span.textContent;
    span.textContent = 'Copied!';
    setTimeout(() => {
      copyBtn.classList.remove('success');
      span.textContent = prev;
    }, 2000);
  });
});

/* ── WAVEFORM VISUALIZER ─────────────────── */
function startWaveform() {
  if (!navigator.mediaDevices?.getUserMedia) return;
  navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
    mediaStream = stream;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser  = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    const src = audioCtx.createMediaStreamSource(stream);
    src.connect(analyser);
    drawWave();
  }).catch(() => {});
}

function drawWave() {
  if (!analyser) return;
  const ctx    = waveCanvas.getContext('2d');
  const W      = waveCanvas.width;
  const H      = waveCanvas.height;
  const buf    = new Uint8Array(analyser.frequencyBinCount);

  function frame() {
    waveAnimId = requestAnimationFrame(frame);
    analyser.getByteTimeDomainData(buf);
    ctx.clearRect(0, 0, W, H);
    ctx.beginPath();
    ctx.strokeStyle = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent').trim() || '#c8a050';
    ctx.lineWidth = 2;
    const step = W / buf.length;
    for (let i = 0; i < buf.length; i++) {
      const y = (buf[i] / 128.0) * (H / 2);
      if (i === 0) ctx.moveTo(i * step, y);
      else ctx.lineTo(i * step, y);
    }
    ctx.stroke();
  }
  frame();
}

function stopWaveform() {
  if (waveAnimId) cancelAnimationFrame(waveAnimId);
  waveAnimId = null;
  if (analyser) { analyser.disconnect(); analyser = null; }
  if (audioCtx)  { audioCtx.close().catch(() => {}); audioCtx = null; }
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
  const ctx = waveCanvas.getContext('2d');
  ctx.clearRect(0, 0, waveCanvas.width, waveCanvas.height);
}

/* ── BACKGROUND PARTICLE CANVAS ─────────── */
(function initBgCanvas() {
  const ctx = bgCanvas.getContext('2d');
  const particles = [];
  const count = 55;

  function resize() {
    bgCanvas.width  = window.innerWidth;
    bgCanvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener('resize', resize);

  const accent = [200, 160, 80];

  for (let i = 0; i < count; i++) {
    particles.push({
      x:   Math.random() * window.innerWidth,
      y:   Math.random() * window.innerHeight,
      r:   Math.random() * 1.2 + 0.3,
      vx:  (Math.random() - 0.5) * 0.3,
      vy:  (Math.random() - 0.5) * 0.3,
      op:  Math.random() * 0.4 + 0.1,
    });
  }

  function draw() {
    ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = bgCanvas.width;
      if (p.x > bgCanvas.width) p.x = 0;
      if (p.y < 0) p.y = bgCanvas.height;
      if (p.y > bgCanvas.height) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${p.op})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ── INIT ────────────────────────────────── */
initRecognition();
setStatus('Ready — Press mic to speak', 'ready');

// Pre-load voices
window.speechSynthesis.onvoiceschanged = () => {
  window.speechSynthesis.getVoices();
};
