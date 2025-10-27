// script.js (module)
import { createCodeShot } from '/node_modules/codeshoot/dist/codeshoot.js';
import '/node_modules/codeshoot/dist/style.css';

// CONFIG
const CHALLENGES_PATH = '/functional-programming/challenges.json';

let challenges = [];
let currentIndex = Number(localStorage.getItem('currentChallengeIndex')) || 0;
let xp = parseInt(localStorage.getItem('peels') || '0', 10) || 0;
let selectedLevelNumber = 1;
let progress = JSON.parse(localStorage.getItem('fc_progress') || '{}');

const el = {
  loadingOverlay: document.getElementById('loading-overlay'),
  loadingCount: document.getElementById('loading-count'),
  appRoot: document.getElementById('app-root'),
  xpDisplay: document.getElementById('xp-display'),
  themeToggle: document.getElementById('theme-toggle'),
  progressBar: document.getElementById('progress-bar'),
  progressText: document.getElementById('progress-text'),
  progressCount: document.getElementById('progress-count'),
  challengeTitle: document.getElementById('challenge-title'),
  challengeCategory: document.getElementById('challenge-category'),
  challengeDesc: document.getElementById('challenge-desc'),
  levelBtns: Array.from(document.querySelectorAll('.level-btn')),
  app: document.getElementById('app'),
  textarea: document.getElementById('user-answer'),
  checkBtn: document.getElementById('check-btn'),
  nextBtn: document.getElementById('next-btn'),
  resetBtn: document.getElementById('reset-btn'),
  feedback: document.getElementById('feedback'),
  testConsole: document.getElementById('test-console'),
  insight: document.getElementById('insight'),
  bestPractice: document.getElementById('best-practice'),
  validationHint: document.getElementById('validation-hint'),
  sidebarTitle: document.getElementById('sidebar-title'),
  sidebarDesc: document.getElementById('sidebar-desc')
};

// ------------------- Helpers -------------------
function saveState() {
  localStorage.setItem('peels', String(xp));
  localStorage.setItem('currentChallengeIndex', String(currentIndex));
  localStorage.setItem('fc_progress', JSON.stringify(progress));
  el.xpDisplay.innerText = `Peels: ${xp}`;
}

function ensureProgressFor(id) {
  if (!progress[id]) progress[id] = { "1": false, "2": false, "3": false };
}

function deepEqual(a, b) {
  try { return JSON.stringify(a) === JSON.stringify(b); }
  catch { return false; }
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Deserialize inline functions from test cases
function deserializeInput(v) {
  if (Array.isArray(v)) return v.map(deserializeInput);
  if (v && typeof v === 'object') {
    if (v.type === 'inline' && typeof v.code === 'string') {
      try {
        return (new Function(`return (${v.code})`))();
      } catch {
        return v.code;
      }
    }
    const out = {};
    for (const k of Object.keys(v)) out[k] = deserializeInput(v[k]);
    return out;
  }
  return v;
}

// Validate purity of user code
function validatePurity(code, rules = { required: [], forbidden: [] }) {
  const lower = code.toLowerCase();
  if (!rules) return { passed: true };

  for (const forb of (rules.forbidden || [])) {
    const rx = new RegExp(`\\b${forb}\\b`, 'i');
    if (rx.test(lower)) return { passed: false, reason: `Forbidden: "${forb}"` };
  }
  for (const req of (rules.required || [])) {
    const rx = new RegExp(`\\b${req.replace(/\.\.\./g, '')}\\b`, 'i');
    if (!rx.test(lower)) return { passed: false, reason: `Required: "${req}"` };
  }
  return { passed: true };
}

// Execute user code safely
function runUserSolve(userCode, args) {
  try {
    userCode = userCode.replace(/\bexport\s+(function|const|let|var)\s+/g, '$1 ');
    const wrapper = new Function(`${userCode}; return typeof solve === 'function' ? solve : null;`);
    const solveFn = wrapper();
    if (typeof solveFn !== 'function') return { error: 'No function named "solve" found.', result: null };

    const result = Array.isArray(args) ? solveFn.apply(null, args) : solveFn(args);
    return { error: null, result };
  } catch (err) {
    return { error: err.message || String(err), result: null };
  }
}

// ------------------- UI -------------------
function updateProgressUI() {
  const total = challenges.length || 0;
  const completed = Object.keys(progress).filter(id => {
    const p = progress[id];
    return p && p['1'] && p['2'] && p['3'];
  }).length;
  const percent = total ? Math.round((completed / total) * 100) : 0;
  el.progressBar.style.width = `${percent}%`;
  el.progressText.innerText = `${percent}% completed`;
  el.progressCount.innerText = `${completed} / ${total} challenges`;
  el.xpDisplay.innerText = `Peels: ${xp}`;
}

function renderLevelButtons(ch) {
  ensureProgressFor(ch.id);
  el.levelBtns.forEach(btn => {
    const lvl = btn.dataset.level;
    const passed = !!progress[ch.id][lvl];
    const prevPassed = lvl === "1" ? true : !!progress[ch.id][String(Number(lvl) - 1)];
    btn.disabled = !prevPassed;
    btn.classList.toggle('passed', passed);
    btn.classList.toggle('locked', !prevPassed && !passed);
    btn.classList.toggle('active', Number(lvl) === selectedLevelNumber);
  });
}

function renderCodePreview(code, title = 'Code') {
  el.app.innerHTML = '';
  createCodeShot({
    code,
    title,
    language: 'javascript',
    theme: document.body.classList.contains('light') ? 'default' : 'twilight',
    container: el.app,
    enableDownload: true,
    enableCopy: true,
    enableFocus: true,
    enableInput: false
  });
}

function renderChallenge() {
  const ch = challenges[currentIndex];
  if (!ch) {
    el.challengeTitle.innerText = 'All challenges complete';
    el.app.innerHTML = `<div class="done">🎉 You finished all challenges!</div>`;
    return;
  }

  ensureProgressFor(ch.id);
  const lvlKey = `Level ${selectedLevelNumber}`;
  const level = ch.levels[lvlKey] || ch.levels['Level 1'];

  el.challengeTitle.innerText = ch.title;
  el.challengeCategory.innerText = ch.category || '';
  el.challengeDesc.innerText = ch.description || '';
  renderLevelButtons(ch);

  const starter = level.starterCode || level.bestPractice || '// implement solve(...)';
  renderCodePreview(starter, `${ch.title} — ${level.label || lvlKey}`);
  el.textarea.value = localStorage.getItem(`draft_${ch.id}_L${selectedLevelNumber}`) || starter;

  el.validationHint.innerText = level.validationHint || '—';
  el.bestPractice.innerText = '';
  el.feedback.innerText = '';
  el.testConsole.innerHTML = '';
  el.insight.innerHTML = '';
}

// ------------------- Logic -------------------
function runTestsForLevel(ch, lvlNum, userCode) {
  const lvlKey = `Level ${lvlNum}`;
  const level = ch.levels[lvlKey];

  const purity = validatePurity(userCode, level.validationRules);
  if (!purity.passed) return { ok: false, message: purity.reason };

  for (const t of (level.testCases || [])) {
    let inputs = Array.isArray(t.input) ? t.input : [t.input];
    inputs = inputs.map(deserializeInput);
    const run = runUserSolve(userCode, inputs.length === 1 ? inputs[0] : inputs);
    if (run.error) return { ok: false, message: `Runtime error: ${run.error}` };
    if (!deepEqual(run.result, t.output)) {
      return { ok: false, message: `Failed: expected ${JSON.stringify(t.output)} but got ${JSON.stringify(run.result)}` };
    }
  }
  return { ok: true };
}

function appendConsoleLine(msg, kind = 'info') {
  const line = document.createElement('div');
  line.className = `console-line ${kind}`;
  line.innerHTML = escapeHtml(msg);
  el.testConsole.prepend(line);
}

// ------------------- Event Handlers -------------------
function bindOnce(target, event, handler) {
  if (!target.dataset.bound) {
    target.addEventListener(event, handler);
    target.dataset.bound = 'true';
  }
}

// ✅ Run Tests
bindOnce(el.checkBtn, 'click', async () => {
  const ch = challenges[currentIndex];
  if (!ch) return;
  const lvl = selectedLevelNumber;
  const code = el.textarea.value;

  localStorage.setItem(`draft_${ch.id}_L${lvl}`, code);
  el.testConsole.innerHTML = '';
  el.feedback.style.color = '#999';
  el.feedback.innerText = `⏳ Running Level ${lvl} tests...`;
  appendConsoleLine(`Running Level ${lvl} tests...`, 'meta');

  await new Promise(r => setTimeout(r, 300));

  const res = runTestsForLevel(ch, lvl, code);
  el.testConsole.innerHTML = ''; // clear duplicate console
  appendConsoleLine(`Running Level ${lvl} tests...`, 'meta');

  if (!res.ok) {
    el.feedback.style.color = '#f85149';
    el.feedback.innerText = `❌ ${res.message}`;
    appendConsoleLine(res.message, 'error');
    return;
  }

  ensureProgressFor(ch.id);
  progress[ch.id][String(lvl)] = true;
  el.feedback.style.color = '#2ea043';
  el.feedback.innerText = `✅ Level ${lvl} cleared!`;
  appendConsoleLine(`✅ Level ${lvl} passed.`, 'success');
  renderLevelButtons(ch);

  const allCleared = progress[ch.id]['1'] && progress[ch.id]['2'] && progress[ch.id]['3'];
  if (allCleared && !localStorage.getItem(`completed_${ch.id}`)) {
    xp += 1;
    localStorage.setItem(`completed_${ch.id}`, '1');
    appendConsoleLine(`🎉 Challenge complete — +1 Peel awarded!`, 'success');
  }

  saveState();
  updateProgressUI();
});

// ✅ Next Challenge
bindOnce(el.nextBtn, 'click', () => {
  const ch = challenges[currentIndex];
  if (!ch) return;
  const done = progress[ch.id]['1'] && progress[ch.id]['2'] && progress[ch.id]['3'];
  if (!done) {
    el.feedback.style.color = '#f85149';
    el.feedback.innerText = 'You must clear all levels first.';
    return;
  }
  currentIndex = (currentIndex + 1) % challenges.length;
  selectedLevelNumber = 1;
  saveState();
  renderChallenge();
  updateProgressUI();
});

// ✅ Reset
bindOnce(el.resetBtn, 'click', () => {
  if (!confirm('Reset all progress?')) return;
  localStorage.clear();
  xp = 0;
  progress = {};
  saveState();
  renderChallenge();
  updateProgressUI();
});

// ✅ Level select
el.levelBtns.forEach(btn => {
  bindOnce(btn, 'click', () => {
    const ch = challenges[currentIndex];
    if (!ch) return;
    const lvl = Number(btn.dataset.level);
    if (lvl > 1 && !progress[ch.id][String(lvl - 1)]) {
      el.feedback.style.color = '#f85149';
      el.feedback.innerText = `Locked — clear Level ${lvl - 1} first.`;
      return;
    }
    selectedLevelNumber = lvl;
    renderChallenge();
  });
});

// ✅ Theme toggle
bindOnce(el.themeToggle, 'click', () => {
  document.body.classList.toggle('light');
  el.themeToggle.textContent = document.body.classList.contains('light') ? '🌞' : '🌙';
  renderChallenge();
});

// ------------------- Init -------------------
async function loadChallenges() {
  try {
    el.loadingOverlay.classList.remove('hidden');
    const res = await fetch(CHALLENGES_PATH);
    if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
    const json = await res.json();
    challenges = json.challenges || [];
    el.loadingCount.innerText = challenges.length;
    challenges.forEach(c => ensureProgressFor(c.id));

    setTimeout(() => {
      el.loadingOverlay.classList.add('hidden');
      el.appRoot.classList.remove('hidden');
      renderChallenge();
      updateProgressUI();
    }, 500);
  } catch (err) {
    el.loadingOverlay.classList.add('hidden');
    el.app.innerHTML = `<div class="error">Unable to load challenges: ${escapeHtml(err.message)}</div>`;
  }
}

saveState();
loadChallenges();
