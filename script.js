/* ==========================================================================
   Gradient Generator — Script
   ========================================================================== */

/* --------------------------------------------------------------------------
   1. State
   -------------------------------------------------------------------------- */
const state = {
  type: 'linear',
  angle: 45,
  stops: [
    { id: 's0', color: '#ff4d8b', position: 0 },
    { id: 's1', color: '#1a3a3a', position: 100 },
  ],
};

let stopIdCounter = 2;

const brandColors = [
  '#ff4d8b', '#1a3a3a', '#b8a4ed', '#ffb084',
  '#e8b94a', '#a4d4c5', '#ff6b5a',
];

let copyTimeoutId = null;

/* --------------------------------------------------------------------------
   2. DOM References
   -------------------------------------------------------------------------- */
const previewEl = document.getElementById('gradient-preview');
const colorStopsEl = document.getElementById('color-stops');
const cssOutputEl = document.getElementById('css-output');
const copyBtn = document.getElementById('copy-btn');
const randomBtn = document.getElementById('random-btn');
const addStopBtn = document.getElementById('add-stop-btn');
const angleSlider = document.getElementById('angle-slider');
const angleValue = document.getElementById('angle-value');
const angleGroup = document.getElementById('angle-group');
const typeLinear = document.getElementById('type-linear');
const typeRadial = document.getElementById('type-radial');
const presetsGrid = document.getElementById('presets-grid');

/* --------------------------------------------------------------------------
   3. Gradient String Builder
   -------------------------------------------------------------------------- */
function buildGradientCSS() {
  const sorted = [...state.stops].sort((a, b) => a.position - b.position);
  const stopsStr = sorted.map(s => `${s.color} ${s.position}%`).join(', ');

  if (state.type === 'radial') {
    return `radial-gradient(circle, ${stopsStr})`;
  }
  return `linear-gradient(${state.angle}deg, ${stopsStr})`;
}

/* --------------------------------------------------------------------------
   4. Render Functions
   -------------------------------------------------------------------------- */
function renderPreview() {
  previewEl.style.background = buildGradientCSS();
}

function renderCSS() {
  cssOutputEl.textContent = `background: ${buildGradientCSS()};`;
}

function renderStops() {
  const html = state.stops.map(stop => `
    <div class="stop-row" data-id="${stop.id}" role="listitem">
      <div class="stop-color-wrap">
        <button class="stop-swatch-btn" style="background-color: ${stop.color}" data-id="${stop.id}" aria-label="Change color stop ${stop.id}"></button>
        <input type="color" class="stop-color-picker" value="${stop.color}" data-id="${stop.id}" tabindex="-1">
      </div>
      <div class="stop-position-wrap">
        <input type="range" class="stop-position-slider" min="0" max="100" value="${stop.position}" step="1" data-id="${stop.id}" aria-label="Position for color stop ${stop.id}">
        <span class="stop-position-value">${Math.round(stop.position)}%</span>
      </div>
      <button class="stop-remove-btn" data-id="${stop.id}" aria-label="Remove color stop" ${state.stops.length <= 2 ? 'disabled' : ''}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3L11 11M11 3L3 11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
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

/* --------------------------------------------------------------------------
   5. Presets
   -------------------------------------------------------------------------- */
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
      <div class="preset-card" role="listitem" data-preset-name="${preset.name}">
        <div class="preset-thumb" style="background: ${bg}"></div>
        <span class="preset-name">${preset.name}</span>
      </div>
    `;
  }).join('');

  presetsGrid.innerHTML = html;
}

/* --------------------------------------------------------------------------
   6. State Update Functions
   -------------------------------------------------------------------------- */
function setType(type) {
  if (state.type === type) return;
  state.type = type;
  renderAll();
}

function setAngle(angle) {
  state.angle = angle;
  renderAngle();
  renderPreview();
  renderCSS();
}

function addStop() {
  const positions = state.stops.map(s => s.position);
  const maxPos = Math.max(...positions);
  const minPos = Math.min(...positions);
  const midPos = Math.round((maxPos + minPos) / 2);

  const color = brandColors[stopIdCounter % brandColors.length];

  state.stops.push({
    id: `s${stopIdCounter}`,
    color,
    position: midPos,
  });
  stopIdCounter++;

  renderStops();
  renderPreview();
  renderCSS();
}

function removeStop(id) {
  if (state.stops.length <= 2) return;
  state.stops = state.stops.filter(s => s.id !== id);
  renderStops();
  renderPreview();
  renderCSS();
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
}

function updateStopPosition(id, position) {
  const stop = state.stops.find(s => s.id === id);
  if (!stop) return;
  stop.position = position;

  const valueEl = colorStopsEl.querySelector(
    `.stop-row[data-id="${id}"] .stop-position-value`
  );
  if (valueEl) valueEl.textContent = `${Math.round(position)}%`;

  renderPreview();
  renderCSS();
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
      id: `s${stopIdCounter}`,
      color: randomHSL(),
      position: pos,
    });
    stopIdCounter++;
  }

  stops.sort((a, b) => a.position - b.position);

  state.type = type;
  state.angle = Math.floor(Math.random() * 360);
  state.stops = stops;

  renderAll();
}

function applyPreset(name) {
  const preset = presets.find(p => p.name === name);
  if (!preset) return;

  state.type = preset.type;
  state.angle = preset.angle;
  state.stops = preset.stops.map((s, i) => ({
    id: `s${stopIdCounter + i}`,
    color: s.color,
    position: s.position,
  }));
  stopIdCounter += preset.stops.length;

  renderAll();
}

/* --------------------------------------------------------------------------
   7. Copy to Clipboard
   -------------------------------------------------------------------------- */
function copyCSS() {
  const text = cssOutputEl.textContent;

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(showCopiedFeedback).catch(() => {
      fallbackCopy(text);
    });
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  showCopiedFeedback();
}

function showCopiedFeedback() {
  if (copyTimeoutId) clearTimeout(copyTimeoutId);

  const originalText = copyBtn.textContent;
  copyBtn.textContent = 'Copied!';
  copyBtn.classList.add('copied');

  copyTimeoutId = setTimeout(() => {
    copyBtn.textContent = originalText;
    copyBtn.classList.remove('copied');
    copyTimeoutId = null;
  }, 1600);
}

/* --------------------------------------------------------------------------
   8. Event Setup
   -------------------------------------------------------------------------- */
function setupEvents() {
  typeLinear.addEventListener('click', () => setType('linear'));
  typeRadial.addEventListener('click', () => setType('radial'));

  angleSlider.addEventListener('input', () => {
    setAngle(parseInt(angleSlider.value, 10));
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

  randomBtn.addEventListener('click', randomGradient);
  copyBtn.addEventListener('click', copyCSS);

  presetsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.preset-card');
    if (card && card.dataset.presetName) {
      applyPreset(card.dataset.presetName);
    }
  });
}

/* --------------------------------------------------------------------------
   9. Init
   -------------------------------------------------------------------------- */
function init() {
  renderPresets();
  renderAll();
  setupEvents();
}

document.addEventListener('DOMContentLoaded', init);
