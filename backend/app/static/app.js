// Echo Vision frontend: plain JavaScript, served by FastAPI from the same address as the API.

const AUTO_EVERY_MS = 4000;
const SAME_SCENE = 0.5; // captions this similar count as "nothing changed"

const $ = (id) => document.getElementById(id);
const els = {
  video: $('video'),
  cameraError: $('camera-error'),
  status: $('status'),
  message: $('message'),
  describe: $('describe'),
  askForm: $('ask-form'),
  question: $('question'),
  ask: $('ask'),
  auto: $('auto'),
  modeDescribe: $('mode-describe'),
  modeAsk: $('mode-ask'),
  flip: $('flip'),
  voice: $('voice'),
  rate: $('rate'),
  rateValue: $('rate-value'),
  modelInfo: $('model-info'),
};

const state = {
  mode: 'describe',
  facing: 'environment',
  stream: null,
  cameraReady: false,
  serverReady: false,
  busy: false,
  auto: false,
  autoTimer: null,
  lastSpoken: '',
};

// ---------- speech ----------

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = Number(els.rate.value);
  speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function announce(text) {
  els.message.textContent = text;
  if (els.voice.checked) speak(text);
}

// ---------- camera ----------

function cameraErrorText(err) {
  switch (err && err.name) {
    case 'NotAllowedError':
      return 'Camera access was blocked. Allow it in your browser settings, then reload.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device.';
    case 'NotReadableError':
      return 'The camera is busy in another app. Close it and reload.';
    default:
      return 'Could not start the camera.';
  }
}

async function startCamera() {
  state.cameraReady = false;
  render();
  if (state.stream) state.stream.getTracks().forEach((t) => t.stop());

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showCameraError('This browser cannot use the camera. Open the site over https or on localhost.');
    return;
  }
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: state.facing }, width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    els.video.srcObject = state.stream;
    await els.video.play();
    els.cameraError.hidden = true;
    state.cameraReady = true;
  } catch (err) {
    showCameraError(cameraErrorText(err));
  }
  render();
}

function showCameraError(text) {
  els.cameraError.textContent = text;
  els.cameraError.hidden = false;
}

// Downscale before upload: BLIP resizes to 384 px anyway, so sending more only adds latency.
function captureFrame(maxSide = 640) {
  const video = els.video;
  const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not capture the camera image.'))), 'image/jpeg', 0.85);
  });
}

// ---------- API ----------

async function post(path, form) {
  const res = await fetch(path, { method: 'POST', body: form, signal: AbortSignal.timeout(30000) });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(typeof body.detail === 'string' ? body.detail : `Server error ${res.status}`);
  }
  return res.json();
}

async function caption() {
  const form = new FormData();
  form.append('file', await captureFrame(), 'frame.jpg');
  const result = await post('/caption', form);
  showLatency(result.latency_ms);
  return result.caption;
}

async function checkHealth() {
  try {
    const res = await fetch('/health', { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error();
    const info = await res.json();
    state.serverReady = true;
    state.modelName = info.caption_model.split('/').pop();
    state.device = info.device;
    els.modelInfo.textContent = `${state.modelName} on ${state.device}`;
  } catch {
    els.modelInfo.textContent = 'Could not reach the model server.';
  }
  render();
}

function showLatency(ms) {
  els.modelInfo.textContent = `${state.modelName} on ${state.device} · last answer in ${ms} ms`;
}

// ---------- caption similarity (for auto mode) ----------

const STOP_WORDS = new Set(['a', 'an', 'the', 'of', 'on', 'in', 'at', 'with', 'and', 'is', 'are', 'to']);

function words(text) {
  return new Set(
    text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !STOP_WORDS.has(w)),
  );
}

// Word overlap (Jaccard) from 0 to 1, so "a man at a desk" -> "a man sitting at a desk" isn't spoken twice.
function similarity(a, b) {
  const wa = words(a);
  const wb = words(b);
  if (wa.size === 0 && wb.size === 0) return 1;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared += 1;
  return shared / (wa.size + wb.size - shared);
}

// ---------- actions ----------

async function run(task) {
  state.busy = true;
  render();
  try {
    await task();
  } catch (err) {
    announce(err.message || 'Something went wrong. Please try again.');
  } finally {
    state.busy = false;
    render();
  }
}

function describeOnce() {
  return run(async () => {
    const text = await caption();
    state.lastSpoken = text;
    announce(text);
  });
}

function askOnce() {
  const question = els.question.value.trim();
  if (question.length < 2) {
    announce('Type a question first, like "Is the door open?"');
    return;
  }
  run(async () => {
    const form = new FormData();
    form.append('file', await captureFrame(), 'frame.jpg');
    form.append('question', question);
    const result = await post('/ask', form);
    showLatency(result.latency_ms);
    announce(result.answer.charAt(0).toUpperCase() + result.answer.slice(1) + '.');
  });
}

// Auto mode: caption every few seconds, speak only when the scene really changes.
async function autoTick() {
  if (!state.auto) return;
  try {
    const text = await caption();
    const speaking = 'speechSynthesis' in window && speechSynthesis.speaking;
    if (state.auto && similarity(text, state.lastSpoken) < SAME_SCENE && !speaking) {
      state.lastSpoken = text;
      announce(text);
    }
  } catch {
    // Skip this round; try again next tick.
  }
  if (state.auto) state.autoTimer = setTimeout(autoTick, AUTO_EVERY_MS);
}

function setAuto(on) {
  state.auto = on;
  clearTimeout(state.autoTimer);
  state.lastSpoken = '';
  if (on) autoTick();
  render();
}

function setMode(mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  if (state.auto) setAuto(false);
  stopSpeaking();
  els.message.textContent =
    mode === 'describe'
      ? 'Point your camera at something and press Describe.'
      : 'Point your camera, type a question, and press Ask.';
  render();
}

// ---------- render ----------

function render() {
  const ready = state.cameraReady && state.serverReady;
  const describing = state.mode === 'describe';

  els.modeDescribe.setAttribute('aria-pressed', String(describing));
  els.modeAsk.setAttribute('aria-pressed', String(!describing));
  els.describe.hidden = !describing;
  els.askForm.hidden = describing;
  els.auto.hidden = !describing;

  els.describe.disabled = !ready || state.busy;
  els.ask.disabled = !ready || state.busy;
  els.auto.disabled = !ready;
  els.auto.setAttribute('aria-pressed', String(state.auto));
  els.auto.textContent = state.auto ? 'Auto: on' : 'Auto: off';
  els.flip.textContent = `Use ${state.facing === 'environment' ? 'front' : 'back'} camera`;
  els.message.setAttribute('aria-live', els.voice.checked ? 'off' : 'polite');

  let status = '';
  if (!state.serverReady) status = 'Connecting to the model…';
  else if (!state.cameraReady) status = 'Starting camera…';
  else if (state.busy) status = 'Thinking…';
  else if (state.auto) status = 'Auto mode is on';
  els.status.textContent = status;
  els.status.hidden = !status || !els.cameraError.hidden;
}

// ---------- events ----------

els.modeDescribe.addEventListener('click', () => setMode('describe'));
els.modeAsk.addEventListener('click', () => setMode('ask'));
els.describe.addEventListener('click', describeOnce);
els.askForm.addEventListener('submit', (e) => {
  e.preventDefault();
  askOnce();
});
els.auto.addEventListener('click', () => {
  setAuto(!state.auto);
  announce(state.auto ? "Auto mode on. I'll speak when the scene changes." : 'Auto mode off.');
});
$('repeat').addEventListener('click', () => speak(els.message.textContent));
$('stop').addEventListener('click', stopSpeaking);
els.flip.addEventListener('click', () => {
  state.facing = state.facing === 'environment' ? 'user' : 'environment';
  startCamera();
});
els.voice.addEventListener('change', render);
els.rate.addEventListener('input', () => {
  els.rateValue.textContent = Number(els.rate.value).toFixed(1);
});

// Space describes, Escape stops speech (only when not typing in a field).
window.addEventListener('keydown', (e) => {
  if (e.target !== document.body) return;
  if (e.code === 'Space' && state.mode === 'describe' && !els.describe.disabled) {
    e.preventDefault();
    describeOnce();
  } else if (e.code === 'Escape') {
    stopSpeaking();
  }
});

checkHealth();
startCamera();