const storageKey = "bpm-tracker-session-history";
const maxSavedSessions = 10;
const tapsRequiredToSave = 6;
const minTapGapMs = 250;

const state = {
  sessionId: null,
  taps: [],
  sessionStart: null,
  timerId: null,
  demoTimerId: null,
};

const bpmValueEl = document.getElementById("bpmValue");
const bpmLabelEl = document.getElementById("bpmLabel");
const bpmMarkerEl = document.getElementById("bpmMarker");
const tapCountEl = document.getElementById("tapCount");
const elapsedTimeEl = document.getElementById("elapsedTime");
const historyListEl = document.getElementById("historyList");

const tapButtonEl = document.getElementById("tapButton");
const runDemoBtnEl = document.getElementById("runDemoBtn");

tapButtonEl.addEventListener("click", () => recordTap());
document.getElementById("newSessionBtn").addEventListener("click", startNewSession);
document.getElementById("clearHistoryBtn").addEventListener("click", clearHistory);
runDemoBtnEl.addEventListener("click", runDemoSession);

document.addEventListener("keydown", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    recordTap();
  }
});

startNewSession();
renderHistory();

function recordTap(timestamp = Date.now(), options = {}) {
  if (!state.sessionStart) {
    state.sessionStart = timestamp;
    state.sessionId = timestamp;
    startTimer();
  }

  const lastTap = state.taps[state.taps.length - 1];
  const isAccidentalDoubleTap = lastTap && timestamp - lastTap < minTapGapMs;

  if (isAccidentalDoubleTap && !options.ignoreMinGap) {
    return;
  }

  state.taps.push(timestamp);
  tapCountEl.textContent = String(state.taps.length);

  if (state.taps.length < 2) {
    bpmValueEl.textContent = "--";
    bpmLabelEl.textContent = "Need at least 2 beats to estimate BPM.";
    return;
  }

  const bpm = estimateBpm(state.taps);
  bpmValueEl.textContent = String(bpm);
  bpmLabelEl.textContent = classifyBpm(bpm);
  renderBpmMarker(bpm);

  if (state.taps.length >= tapsRequiredToSave) {
    saveSession(bpm);
  }
}

function estimateBpm(taps) {
  const recent = taps.slice(-8);
  const intervals = [];

  for (let i = 1; i < recent.length; i += 1) {
    intervals.push(recent[i] - recent[i - 1]);
  }

  const avgIntervalMs = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
  return Math.round(60000 / avgIntervalMs);
}

function classifyBpm(bpm) {
  if (bpm < 50) return "Concerning low (<50 BPM).";
  if (bpm <= 59) return "Healthy / athletic resting range (50-59 BPM).";
  if (bpm <= 100) return "Normal adult resting range (60-100 BPM).";
  return "Concerning high (>100 BPM).";
}

function renderBpmMarker(bpm) {
  const min = 30;
  const max = 140;
  const clamped = Math.min(Math.max(bpm, min), max);
  const percent = ((clamped - min) / (max - min)) * 100;

  bpmMarkerEl.hidden = false;
  bpmMarkerEl.style.top = `${100 - percent}%`;
}

function saveSession(bpm) {
  const history = getHistory();
  const endedAt = state.taps[state.taps.length - 1];
  const durationSec = ((endedAt - state.sessionStart) / 1000).toFixed(1);

  const entry = {
    id: state.sessionId,
    endedAt,
    bpm,
    beats: state.taps.length,
    durationSec,
    label: classifyBpm(bpm),
  };

  const existingIndex = history.findIndex((item) => item.id === state.sessionId);
  if (existingIndex >= 0) {
    history[existingIndex] = entry;
  } else {
    history.unshift(entry);
  }

  localStorage.setItem(storageKey, JSON.stringify(history.slice(0, maxSavedSessions)));
  renderHistory();
}

function getHistory() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function renderHistory() {
  const history = getHistory();
  historyListEl.innerHTML = "";

  if (!history.length) {
    historyListEl.innerHTML = "<li>No sessions saved yet.</li>";
    return;
  }

  history.forEach((item) => {
    const li = document.createElement("li");
    const when = new Date(item.endedAt).toLocaleString();
    li.textContent = `${when} — ${item.bpm} BPM (${item.beats} beats in ${item.durationSec}s) — ${item.label}`;
    historyListEl.appendChild(li);
  });
}

function clearHistory() {
  localStorage.removeItem(storageKey);
  renderHistory();
}

function startNewSession() {
  state.sessionId = null;
  state.taps = [];
  state.sessionStart = null;
  tapCountEl.textContent = "0";
  elapsedTimeEl.textContent = "0.0s";
  bpmValueEl.textContent = "--";
  bpmLabelEl.textContent = "Waiting for enough beats...";
  bpmMarkerEl.hidden = true;
  stopTimer();
  stopDemo();
}

function startTimer() {
  stopTimer();
  state.timerId = setInterval(() => {
    if (!state.sessionStart) return;
    const elapsed = ((Date.now() - state.sessionStart) / 1000).toFixed(1);
    elapsedTimeEl.textContent = `${elapsed}s`;
  }, 100);
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function runDemoSession() {
  startNewSession();
  runDemoBtnEl.disabled = true;
  tapButtonEl.disabled = true;

  const demoBpm = 72;
  const beats = 12;
  const intervalMs = Math.round(60000 / demoBpm);
  const baseTime = Date.now();
  let played = 0;

  state.demoTimerId = setInterval(() => {
    played += 1;
    const syntheticTimestamp = baseTime + played * intervalMs;
    recordTap(syntheticTimestamp, { ignoreMinGap: true });

    if (played >= beats) {
      stopDemo();
    }
  }, intervalMs);
}

function stopDemo() {
  if (state.demoTimerId) {
    clearInterval(state.demoTimerId);
    state.demoTimerId = null;
  }
  runDemoBtnEl.disabled = false;
  tapButtonEl.disabled = false;
}
