const CONFIG = {
  MAX_STOPS: 10,
  MIN_STOPS: 2,
  MAX_HISTORY: 20,
  HISTORY_KEY: 'gradient-gen-history',
  CANVAS_WIDTH: 1920,
  CANVAS_HEIGHT: 1280,
  DEBOUNCE_MS: 300,
};

const ANGLE_PRESETS = [0, 45, 90, 135, 180];

const BRAND_COLORS = [
  '#ff4d8b', '#1a3a3a', '#b8a4ed', '#ffb084',
  '#e8b94a', '#a4d4c5', '#ff6b5a',
];

let stopIdCounter = 2;
let copyTimeoutId = null;

const state = {
  type: 'linear',
  angle: 45,
  stops: [
    { id: 's0', color: '#ff4d8b', position: 0, locked: false },
    { id: 's1', color: '#1a3a3a', position: 100, locked: false },
  ],
};

const $ = (id) => document.getElementById(id);

const previewEl = $('gradient-preview');
const colorStopsEl = $('color-stops');
const cssOutputEl = $('css-output');
const copyBtn = $('copy-btn');
const copyVarsBtn = $('copy-vars-btn');
const copyTailwindBtn = $('copy-tailwind-btn');
const randomBtn = $('random-btn');
const reverseBtn = $('reverse-btn');
const shuffleBtn = $('shuffle-btn');
const addStopBtn = $('add-stop-btn');
const downloadBtn = $('download-btn');
const angleSlider = $('angle-slider');
const angleValue = $('angle-value');
const angleGroup = $('angle-group');
const anglePresets = $('angle-presets');
const typeLinear = $('type-linear');
const typeRadial = $('type-radial');
const presetsGrid = $('presets-grid');
const historyGrid = $('history-grid');
const historyEmpty = $('history-empty');
const clearHistoryBtn = $('clear-history-btn');
const toastContainer = $('toast-container');

function debounce(fn, delay) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

function generateId() {
  return `s${stopIdCounter++}`;
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function formatTimeAgo(dateStr) {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.max(0, now - then);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function buildGradientCSS(type, angle, stops) {
  const sorted = [...stops].sort((a, b) => a.position - b.position);
  const stopsStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ');
  if (type === 'radial') {
    return `radial-gradient(circle, ${stopsStr})`;
  }
  return `linear-gradient(${angle}deg, ${stopsStr})`;
}

function getCurrentGradientCSS() {
  return buildGradientCSS(state.type, state.angle, state.stops);
}

function renderPreview() {
  previewEl.style.background = getCurrentGradientCSS();
}

function renderCSS() {
  cssOutputEl.textContent = `background: ${getCurrentGradientCSS()};`;
}

function renderStops() {
  const html = state.stops.map(stop => `
    <div class="stop-row${stop.locked ? ' is-locked' : ''}" data-id="${stop.id}" role="listitem">
      <div class="stop-color-wrap">
        <button class="stop-swatch-btn" style="background-color: ${stop.color}" data-id="${stop.id}" aria-label="Change color for stop at ${stop.position}%"></button>
        <input type="color" class="stop-color-picker" value="${stop.color}" data-id="${stop.id}" tabindex="-1">
      </div>
      <div class="stop-position-wrap">
        <input type="range" class="stop-position-slider" min="0" max="100" value="${stop.position}" step="1" data-id="${stop.id}" aria-label="Position for color stop at ${Math.round(stop.position)}%">
        <span class="stop-position-value">${Math.round(stop.position)}%</span>
      </div>
      <button class="stop-lock-btn${stop.locked ? ' is-locked' : ''}" data-id="${stop.id}" aria-label="${stop.locked ? 'Unlock' : 'Lock'} color" aria-pressed="${stop.locked}">
        ${stop.locked
          ? '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><rect x="2.5" y="5.5" width="7" height="5" rx="0.5" stroke="currentColor" stroke-width="1.2"/><path d="M4 5.5V3.5a2 2 0 014 0v2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>'
          : '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><rect x="2.5" y="5.5" width="7" height="5" rx="0.5" stroke="currentColor" stroke-width="1.2"/><path d="M4 5.5V3.5a2 2 0 014 0" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>'}
      </button>
      <button class="stop-remove-btn" data-id="${stop.id}" aria-label="Remove color stop" ${state.stops.length <= CONFIG.MIN_STOPS ? 'disabled' : ''}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3 3L11 11M11 3L3 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      </button>
    </div>
  `).join('');
  colorStopsEl.innerHTML = html;
}

function renderAngle() {
  if (state.type === 'linear') {
    angleGroup.classList.add('visible');
  } else {
    angleGroup.classList.remove('visible');
  }
  angleSlider.value = state.angle;
  angleValue.textContent = `${state.angle}\u00B0`;
}

function renderType() {
  const isLinear = state.type === 'linear';
  typeLinear.classList.toggle('active', isLinear);
  typeRadial.classList.toggle('active', !isLinear);
  typeLinear.setAttribute('aria-checked', isLinear);
  typeRadial.setAttribute('aria-checked', !isLinear);
}

function renderAll() {
  renderType();
  renderAngle();
  renderStops();
  renderPreview();
  renderCSS();
}

const presets = [
  {
    name: 'Sunset',
    type: 'linear',
    angle: 135,
    stops: [{ color: '#ff4d8b', position: 0 }, { color: '#ffb084', position: 100 }],
  },
  {
    name: 'Ocean',
    type: 'linear',
    angle: 135,
    stops: [{ color: '#1a3a3a', position: 0 }, { color: '#a4d4c5', position: 100 }],
  },
  {
    name: 'Lavender',
    type: 'linear',
    angle: 180,
    stops: [{ color: '#b8a4ed', position: 0 }, { color: '#a4d4c5', position: 100 }],
  },
  {
    name: 'Peach',
    type: 'linear',
    angle: 90,
    stops: [{ color: '#ffb084', position: 0 }, { color: '#e8b94a', position: 100 }],
  },
  {
    name: 'Midnight',
    type: 'linear',
    angle: 180,
    stops: [{ color: '#0a0a0a', position: 0 }, { color: '#1a3a3a', position: 100 }],
  },
  {
    name: 'Mint',
    type: 'radial',
    angle: 0,
    stops: [{ color: '#a4d4c5', position: 0 }, { color: '#b8a4ed', position: 100 }],
  },
  {
    name: 'Coral',
    type: 'linear',
    angle: 45,
    stops: [{ color: '#ff6b5a', position: 0 }, { color: '#ff4d8b', position: 100 }],
  },
  {
    name: 'Warmth',
    type: 'linear',
    angle: 135,
    stops: [
      { color: '#e8b94a', position: 0 },
      { color: '#ffb084', position: 50 },
      { color: '#ff4d8b', position: 100 },
    ],
  },
  {
    name: 'Berry',
    type: 'linear',
    angle: 90,
    stops: [{ color: '#ff4d8b', position: 0 }, { color: '#b8a4ed', position: 100 }],
  },
  {
    name: 'Clay',
    type: 'radial',
    angle: 0,
    stops: [{ color: '#fffaf0', position: 0 }, { color: '#f5f0e0', position: 100 }],
  },
];

function getPresetCSS(preset) {
  const sorted = [...preset.stops].sort((a, b) => a.position - b.position);
  const stopsStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ');
  if (preset.type === 'radial') {
    return `radial-gradient(circle, ${stopsStr})`;
  }
  return `linear-gradient(${preset.angle}deg, ${stopsStr})`;
}

function renderPresets() {
  const html = presets.map(preset => {
    const bg = getPresetCSS(preset);
    return `
      <div class="preset-card" tabindex="0" role="button" data-preset-name="${preset.name}" aria-label="Apply ${preset.name} preset">
        <div class="preset-thumb" style="background: ${bg}"></div>
        <span class="preset-name">${preset.name}</span>
      </div>
    `;
  }).join('');
  presetsGrid.innerHTML = html;
}

function setType(type) {
  if (state.type === type) return;
  state.type = type;
  renderAll();
  scheduleHistorySave();
}

function setAngle(angle) {
  state.angle = clamp(Math.round(angle), 0, 360);
  renderAngle();
  renderPreview();
  renderCSS();
  updateURL();
}

function commitAngle(angle) {
  setAngle(angle);
  scheduleHistorySave();
}

function addStop() {
  if (state.stops.length >= CONFIG.MAX_STOPS) {
    showToast('Maximum 10 color stops', 'info');
    return;
  }
  const positions = state.stops.map(s => s.position);
  const maxPos = Math.max(...positions);
  const minPos = Math.min(...positions);
  const midPos = Math.round((maxPos + minPos) / 2);
  const color = BRAND_COLORS[stopIdCounter % BRAND_COLORS.length];
  state.stops.push({
    id: generateId(),
    color,
    position: midPos,
    locked: false,
  });
  renderStops();
  renderPreview();
  renderCSS();
  scheduleHistorySave();
}

function removeStop(id) {
  if (state.stops.length <= CONFIG.MIN_STOPS) return;
  state.stops = state.stops.filter(s => s.id !== id);
  renderStops();
  renderPreview();
  renderCSS();
  scheduleHistorySave();
}

function updateStopColor(id, color) {
  const stop = state.stops.find(s => s.id === id);
  if (!stop) return;
  stop.color = color;
  const swatch = colorStopsEl.querySelector(`.stop-swatch-btn[data-id="${id}"]`);
  if (swatch) swatch.style.backgroundColor = color;
  const picker = colorStopsEl.querySelector(`.stop-color-picker[data-id="${id}"]`);
  if (picker) picker.value = color;
  renderPreview();
  renderCSS();
  scheduleHistorySave();
}

function updateStopPosition(id, position) {
  const stop = state.stops.find(s => s.id === id);
  if (!stop) return;
  stop.position = clamp(Math.round(position), 0, 100);
  const valueEl = colorStopsEl.querySelector(
    `.stop-row[data-id="${id}"] .stop-position-value`
  );
  if (valueEl) valueEl.textContent = `${stop.position}%`;
  renderPreview();
  renderCSS();
}

function commitStopPosition(id, position) {
  updateStopPosition(id, position);
  scheduleHistorySave();
}

function toggleLock(id) {
  const stop = state.stops.find(s => s.id === id);
  if (!stop) return;
  stop.locked = !stop.locked;
  renderStops();
  showToast(stop.locked ? 'Color locked' : 'Color unlocked', 'info');
}

function randomHSL() {
  const hue = Math.floor(Math.random() * 360);
  const sat = Math.floor(Math.random() * 25 + 60);
  const lit = Math.floor(Math.random() * 25 + 35);
  return `hsl(${hue}, ${sat}%, ${lit}%)`;
}

function randomGradient() {
  const type = Math.random() > 0.3 ? 'linear' : 'radial';
  const numStops = Math.floor(Math.random() * 3) + 2;
  const stops = [];
  const usedPositions = new Set();
  for (let i = 0; i < numStops; i++) {
    let pos;
    do {
      pos = Math.round(Math.random() * 100);
    } while (usedPositions.has(pos));
    usedPositions.add(pos);
    stops.push({
      id: generateId(),
      color: randomHSL(),
      position: pos,
      locked: false,
    });
  }
  stops.sort((a, b) => a.position - b.position);
  state.type = type;
  state.angle = Math.floor(Math.random() * 360);
  state.stops = stops;
  renderAll();
  updateURL();
  scheduleHistorySave();
  showToast('Random gradient generated', 'info');
}

function reverseGradient() {
  const sorted = [...state.stops].sort((a, b) => a.position - b.position);
  const reversed = sorted.map((s, i, arr) => ({
    ...s,
    color: arr[arr.length - 1 - i].color,
  }));
  state.stops = reversed;
  renderStops();
  renderPreview();
  renderCSS();
  scheduleHistorySave();
  showToast('Gradient reversed', 'info');
}

function shuffleColors() {
  state.stops = state.stops.map(s => {
    if (s.locked) return s;
    return { ...s, color: randomHSL() };
  });
  renderStops();
  renderPreview();
  renderCSS();
  scheduleHistorySave();
  showToast('Colors shuffled', 'info');
}

function setAnglePreset(deg) {
  commitAngle(deg);
}

function applyPreset(name) {
  const preset = presets.find(p => p.name === name);
  if (!preset) return;
  state.type = preset.type;
  state.angle = preset.angle;
  state.stops = preset.stops.map(s => ({
    id: generateId(),
    color: s.color,
    position: s.position,
    locked: false,
  }));
  renderAll();
  updateURL();
  scheduleHistorySave();
}

function serializeState() {
  const p = [];
  p.push(`t=${encodeURIComponent(state.type)}`);
  p.push(`a=${state.angle}`);
  p.push(`c=${state.stops.map(s => encodeURIComponent(s.color)).join(',')}`);
  p.push(`p=${state.stops.map(s => s.position).join(',')}`);
  return p.join('&');
}

function deserializeParams() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has('t') || !params.has('c') || !params.has('p')) return false;
  const type = params.get('t');
  if (type !== 'linear' && type !== 'radial') return false;
  const angle = parseInt(params.get('a'), 10);
  if (isNaN(angle) || angle < 0 || angle > 360) return false;
  const colors = params.get('c').split(',').filter(Boolean);
  const positions = params.get('p').split(',').map(Number);
  if (colors.length < 2 || colors.length !== positions.length) return false;
  if (positions.some(isNaN) || positions.some(p => p < 0 || p > 100)) return false;
  state.type = type;
  state.angle = angle;
  state.stops = colors.map((color, i) => ({
    id: generateId(),
    color: decodeURIComponent(color),
    position: clamp(Math.round(positions[i]), 0, 100),
    locked: false,
  }));
  return true;
}

function updateURL() {
  const params = serializeState();
  const url = `${window.location.pathname}?${params}`;
  history.replaceState(null, '', url);
}

function loadFromURL() {
  return deserializeParams();
}

function saveToHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(CONFIG.HISTORY_KEY) || '[]');
    const entry = {
      id: Date.now().toString(36),
      type: state.type,
      angle: state.angle,
      stops: state.stops.map(s => ({
        color: s.color,
        position: s.position,
      })),
      timestamp: new Date().toISOString(),
    };
    history.unshift(entry);
    while (history.length > CONFIG.MAX_HISTORY) history.pop();
    localStorage.setItem(CONFIG.HISTORY_KEY, JSON.stringify(history));
    renderHistory();
  } catch {
    /* localStorage may be unavailable */
  }
}

const scheduleHistorySave = debounce(saveToHistory, CONFIG.DEBOUNCE_MS);

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
}

function clearHistory() {
  try {
    localStorage.removeItem(CONFIG.HISTORY_KEY);
    renderHistory();
    showToast('History cleared', 'info');
  } catch {
    /* localStorage may be unavailable */
  }
}

function renderHistory() {
  const history = loadHistory();
  if (history.length === 0) {
    historyGrid.innerHTML = `
      <div class="empty-state" id="history-empty">
        <p>No gradient history yet. Start creating gradients and they'll appear here.</p>
      </div>
    `;
    return;
  }
  const html = history.map((entry, index) => {
    const bg = buildGradientCSS(entry.type, entry.angle, entry.stops);
    return `
      <div class="history-card" tabindex="0" role="button" data-index="${index}" aria-label="Restore gradient from ${formatTimeAgo(entry.timestamp)}">
        <div class="history-thumb" style="background: ${bg}"></div>
        <div class="history-info">
          <span class="history-type">${entry.type === 'linear' ? 'Linear' : 'Radial'} · ${entry.angle}°</span>
          <span class="history-time">${formatTimeAgo(entry.timestamp)}</span>
        </div>
      </div>
    `;
  }).join('');
  historyGrid.innerHTML = html;
}

function restoreFromHistory(index) {
  const history = loadHistory();
  const entry = history[index];
  if (!entry) return;
  state.type = entry.type;
  state.angle = entry.angle;
  state.stops = entry.stops.map(s => ({
    id: generateId(),
    color: s.color,
    position: s.position,
    locked: false,
  }));
  renderAll();
  updateURL();
  showToast('Gradient restored from history', 'info');
}

function copyToClipboard(text, message) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => {
      showToast(message || 'Copied to clipboard', 'success');
    }).catch(() => {
      fallbackCopy(text, message);
    });
  } else {
    fallbackCopy(text, message);
  }
}

function fallbackCopy(text, message) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  showToast(message || 'Copied to clipboard', 'success');
}

function copyCSS() {
  const text = cssOutputEl.textContent;
  copyToClipboard(text, 'CSS copied to clipboard');
}

function copyCSSVariables() {
  const css = getCurrentGradientCSS();
  const text = `:root {\n  --gradient: ${css};\n  --gradient-type: ${state.type};\n  --gradient-angle: ${state.angle}deg;\n  --gradient-colors: ${state.stops.map(s => s.color).join(', ')};\n  --gradient-positions: ${state.stops.map(s => `${s.position}%`).join(', ')};\n}`;
  copyToClipboard(text, 'CSS variables copied');
}

function copyTailwind() {
  const css = getCurrentGradientCSS();
  const tailwindClass = css
    .replace(/,\s*/g, '_,')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
  const text = `bg-[${tailwindClass}]`;
  copyToClipboard(text, 'Tailwind class copied');
}

function downloadPNG() {
  const canvas = document.createElement('canvas');
  const w = CONFIG.CANVAS_WIDTH;
  const h = CONFIG.CANVAS_HEIGHT;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const sorted = [...state.stops].sort((a, b) => a.position - b.position);
  if (state.type === 'linear') {
    const angleRad = state.angle * Math.PI / 180;
    const halfDiag = Math.sqrt(w * w + h * h) / 2;
    const cx = w / 2;
    const cy = h / 2;
    const dx = Math.sin(angleRad) * halfDiag;
    const dy = -Math.cos(angleRad) * halfDiag;
    const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    sorted.forEach(s => grad.addColorStop(clamp(s.position / 100, 0, 1), s.color));
    ctx.fillStyle = grad;
  } else {
    const radius = Math.sqrt(w * w + h * h) / 2;
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, radius);
    sorted.forEach(s => grad.addColorStop(clamp(s.position / 100, 0, 1), s.color));
    ctx.fillStyle = grad;
  }
  ctx.fillRect(0, 0, w, h);
  canvas.toBlob((blob) => {
    if (!blob) {
      showToast('Failed to generate image', 'info');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gradient.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Gradient downloaded as PNG', 'success');
  }, 'image/png');
}

function showToast(message, type) {
  type = type || 'success';
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  const icon = type === 'success'
    ? '<span class="toast-icon"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 8l3 3 5-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
    : '<span class="toast-icon"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.5"/><path d="M8 5v3.5M8 11v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></span>';
  toast.innerHTML = `${icon}<span class="toast-message">${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-exit');
    toast.addEventListener('animationend', () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, { once: true });
  }, 3000);
}

function setupEvents() {
  typeLinear.addEventListener('click', () => setType('linear'));
  typeRadial.addEventListener('click', () => setType('radial'));

  angleSlider.addEventListener('input', () => {
    setAngle(parseInt(angleSlider.value, 10));
  });
  angleSlider.addEventListener('change', () => {
    commitAngle(parseInt(angleSlider.value, 10));
  });

  anglePresets.addEventListener('click', (e) => {
    const btn = e.target.closest('.angle-preset-btn');
    if (btn) setAnglePreset(parseInt(btn.dataset.angle, 10));
  });

  addStopBtn.addEventListener('click', addStop);

  colorStopsEl.addEventListener('click', (e) => {
    const swatchBtn = e.target.closest('.stop-swatch-btn');
    if (swatchBtn) {
      const id = swatchBtn.dataset.id;
      const picker = swatchBtn.parentElement.querySelector('.stop-color-picker');
      if (picker) picker.click();
      return;
    }
    const lockBtn = e.target.closest('.stop-lock-btn');
    if (lockBtn) {
      toggleLock(lockBtn.dataset.id);
      return;
    }
    const removeBtn = e.target.closest('.stop-remove-btn');
    if (removeBtn && !removeBtn.disabled) {
      removeStop(removeBtn.dataset.id);
    }
  });

  colorStopsEl.addEventListener('input', (e) => {
    const picker = e.target.closest('.stop-color-picker');
    if (picker) {
      updateStopColor(picker.dataset.id, picker.value);
      return;
    }
    const slider = e.target.closest('.stop-position-slider');
    if (slider) {
      updateStopPosition(slider.dataset.id, parseFloat(slider.value));
    }
  });

  colorStopsEl.addEventListener('change', (e) => {
    const slider = e.target.closest('.stop-position-slider');
    if (slider) {
      commitStopPosition(slider.dataset.id, parseFloat(slider.value));
    }
  });

  randomBtn.addEventListener('click', randomGradient);
  reverseBtn.addEventListener('click', reverseGradient);
  shuffleBtn.addEventListener('click', shuffleColors);
  copyBtn.addEventListener('click', copyCSS);
  copyVarsBtn.addEventListener('click', copyCSSVariables);
  copyTailwindBtn.addEventListener('click', copyTailwind);
  downloadBtn.addEventListener('click', downloadPNG);
  clearHistoryBtn.addEventListener('click', clearHistory);

  presetsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.preset-card');
    if (card && card.dataset.presetName) {
      applyPreset(card.dataset.presetName);
    }
  });

  presetsGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.preset-card');
      if (card && card.dataset.presetName) {
        e.preventDefault();
        applyPreset(card.dataset.presetName);
      }
    }
  });

  historyGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.history-card');
    if (card && card.dataset.index !== undefined) {
      restoreFromHistory(parseInt(card.dataset.index, 10));
    }
  });

  historyGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.history-card');
      if (card && card.dataset.index !== undefined) {
        e.preventDefault();
        restoreFromHistory(parseInt(card.dataset.index, 10));
      }
    }
  });
}

function init() {
  const restored = loadFromURL();
  renderPresets();
  renderAll();
  renderHistory();
  setupEvents();
  if (!restored) {
    updateURL();
    scheduleHistorySave();
  }
}

document.addEventListener('DOMContentLoaded', init);
