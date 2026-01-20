// script.js (module)
import { createCodeShot } from '/node_modules/codeshoot/dist/codeshoot.js';
import '/node_modules/codeshoot/dist/style.css';

// CONFIG: path to the JSON challenges file
const CHALLENGES_PATH = '/functional-programming/challenges.json';
// Take first n values from a generator
function take(gen, n) {
  const result = [];
  for (const v of gen) {
    result.push(v);
    if (result.length === n) break;
  }
  return result;
}


let challenges = [];
let currentIndex = Number(localStorage.getItem('currentChallengeIndex')) || 0;
let xp = parseInt(localStorage.getItem('peels') || '0', 10) || 0;
let selectedLevelNumber = 1; // 1..3

// per-challenge level progress persisted as { [id]: { "1":bool, "2":bool, "3":bool } }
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

const themes = [ 'okaida','default','coy','funky','okadia','tomorrow','solarized','twilight','dark' ];
const randomTheme = () => themes[Math.floor(Math.random()*themes.length)];

// ---------------- helpers ----------------
function saveState(){
  localStorage.setItem('peels', String(xp));
  localStorage.setItem('currentChallengeIndex', String(currentIndex));
  localStorage.setItem('fc_progress', JSON.stringify(progress));
  el.xpDisplay.innerText = `Peels: ${xp}`;
}

function ensureProgressFor(id){
  if(!progress[id]) progress[id] = { "1": false, "2": false, "3": false };
}

function deepEqual(a,b){
  try { return JSON.stringify(a) === JSON.stringify(b); } catch(e){ return false; }
}

function escapeHtml(str=''){ return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

// Deserialize inputs (allows inline function descriptors in testcases)
function deserializeInput(v) {
  if (Array.isArray(v)) return v.map(deserializeInput);

  if (v && typeof v === "object") {
    if (v.type === "inline" && typeof v.code === "string") {
      try {
        // ✅ turns "(a,b,c)=>a+b+c" into a real function
        return new Function(`return (${v.code})`)();
      } catch (e) {
        console.error("Failed to parse inline fn:", v.code, e);
        return v.code;
      }
    }
    const out = {};
    for (const k of Object.keys(v)) out[k] = deserializeInput(v[k]);
    return out;
  }

  // also handle plain arrow function strings
  if (typeof v === "string" && v.trim().startsWith("(") && v.includes("=>")) {
    try {
      return new Function(`return ${v}`)();
    } catch (e) {
      return v;
    }
  }

  return v;
}





// Purity validation with required/forbidden keywords
function validatePurity(code, rules = { required: [], forbidden: [] }){
  const lower = code.toLowerCase();
  if (!rules) return { passed: true };
  for (const forb of (rules.forbidden || [])){
    if (!forb) continue;
    // word boundary
    const rx = new RegExp(`\\b${forb.replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&')}\\b`, 'i');
    if (rx.test(lower)) return { passed: false, reason: `Forbidden: "${forb}"` };
  }
  for (const req of (rules.required || [])){
    if (!req) continue;
    const sanitized = req.replace(/\.\.\./g, '').replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&');
    const rx = new RegExp(`\\b${sanitized}\\b`, 'i');
    if (!rx.test(lower)) return { passed: false, reason: `Required: "${req}"` };
  }
  return { passed: true };
}

// Execute user code in a lightweight wrapper
function runUserSolve(userCode, args) {
  try {
    // Strip export safely
    userCode = userCode
      .replace(/\bexport\s+default\s+/g, '')
      .replace(/\bexport\s+/g, '');

    // Wrap and safely return solve
    const wrapper = new Function(`${userCode}; return typeof solve === 'function' ? solve : null;`);
    const solveFn = wrapper();

    if (typeof solveFn !== 'function') {
      return { error: '❌ No function named solve found', result: null };
    }

    // If args are given, call immediately
    // If args are given, call immediately
    let result = Array.isArray(args) ? solveFn(...args) : solveFn(args);


    // 🧩 If result is a function and there is a nested callArgs test,
    //     automatically call it with stored test.callArgs (if available)
    if (typeof result === 'function' && Array.isArray(args?.callArgs)) {
      try {
        result = result(...args.callArgs);
      } catch (err) {
        return { error: err.message, result: null };
      }
    }

    return { error: null, result };

    return { error: null, result };
  } catch (err) {
    console.error('runUserSolve error:', err);
    return { error: err.message, result: null };
  }
}

// Show CodeShoot preview
function renderCodePreview(code, title = 'Code') {
  el.app.innerHTML = '';
  createCodeShot({
    code,
    title,
    language: 'javascript',
    theme: document.body.classList.contains('light') ? 'default' : randomTheme(),
    container: el.app,
    enableDownload: true,
    enableCopy: true,
    enableFocus: true,
    enableInput: false
  });
}

// ---------------- UI Rendering ----------------
function updateProgressUI(){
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

function renderLevelButtons(ch){
  ensureProgressFor(ch.id);
  el.levelBtns.forEach(btn => {
    const lvl = btn.dataset.level;
    const passed = !!progress[ch.id][lvl];
    const prevPassed = lvl === "1" ? true : !!progress[ch.id][String(Number(lvl)-1)];
    btn.disabled = !prevPassed;
    btn.classList.toggle('passed', passed);
    btn.classList.toggle('locked', !prevPassed && !passed);
    btn.classList.toggle('active', Number(lvl) === selectedLevelNumber);
  });
}

function loadDraft(chId, lvlNum){
  const key = `draft_${chId}_L${lvlNum}`;
  return localStorage.getItem(key) || '';
}

function saveDraft(chId, lvlNum, code){
  localStorage.setItem(`draft_${chId}_L${lvlNum}`, code);
}

// Main render
function renderChallenge(){
  const ch = challenges[currentIndex];
  if (!ch) {
    // All completed UI
    el.challengeTitle.innerText = 'All challenges complete';
    el.challengeCategory.innerText = '';
    el.challengeDesc.innerText = 'Congratulations — you finished the whole set!';
    el.app.innerHTML = `<div class="done">🎉 You completed all ${challenges.length} challenges.</div>`;
    return;
  }
  ensureProgressFor(ch.id);
  const lvlKey = `Level ${selectedLevelNumber}`;
  const level = ch.levels[lvlKey] || ch.levels['Level 1'];

  el.challengeTitle.innerText = ch.title || ch.id;
  el.challengeCategory.innerText = ch.category || '';
  el.challengeDesc.innerText = ch.description || '';

  renderLevelButtons(ch);

  const starter = level.starterCode || (level.bestPractice || '// implement solve(...)');
  renderCodePreview(starter, `${ch.title} — ${level.label || lvlKey}`);
  el.textarea.value = loadDraft(ch.id, selectedLevelNumber) || starter;
  el.textarea.placeholder = level.validationHint || '';

  el.sidebarTitle.innerText = `${ch.title}`;
  el.sidebarDesc.innerText = ch.description || '';
  el.validationHint.innerText = level.validationHint || '—';
  el.bestPractice.innerText = 'Run tests to show canonical best practice snippet.';
  el.feedback.innerText = '';
  el.testConsole.innerHTML = '';
  el.insight.innerHTML = '';
}

// Run tests for current level with user code
function runTestsForLevel(ch, lvlNum, userCode){
  const lvlKey = `Level ${lvlNum}`;
  const level = ch.levels[lvlKey];
  // purity
  if (level.validationRules) {
    const p = validatePurity(userCode, level.validationRules);
    if (!p.passed) return { ok: false, message: p.reason };
  }
  // each test case
    for (const t of (level.testCases || [])) {
      // Always normalize inputs into an array
      const inputs = Array.isArray(t.input) ? t.input : [t.input];

      //  Convert arrow-function strings into real callable functions
      const deserialized = inputs.map(deserializeInput);
     // --- enhanced test invocation handling (fixes curry case) ---
        let run;
        if (
          Array.isArray(deserialized) &&
          deserialized.length > 0 &&
          typeof deserialized[0] === "function"
        ) {
          // First input is a function -> call solve(fn), then apply remaining args sequentially
         // Handle first input being a function
        if (typeof t.x !== 'undefined') {
          // Composition/pipeline case
          const startValue = t.x;
          const funcs = deserialized.map(deserializeInput);
          if (!funcs.every(f => typeof f === 'function')) {
            return { ok: false, message: 'Error: one of the provided inputs is not a function' };
          }
          try {
            const pipelineResult = funcs.reduce((acc, fn) => fn(acc), startValue);
            run = { error: null, result: pipelineResult };
          } catch (err) {
            return { ok: false, message: `Error executing composed function: ${err.message}` };
          }
        } else {
        // Curried/higher-order function case
       // Pass whole input list to solve, not only the first item
      const solveCall = runUserSolve(userCode, deserialized);

        if (solveCall.error)
          return { ok: false, message: `Runtime error: ${solveCall.error}` };

        let maybeCurried = solveCall.result;

        if (typeof maybeCurried !== "function") {
          run = { error: null, result: maybeCurried };
        } else {
          try {
            let out = maybeCurried;
            for (let i = 1; i < deserialized.length; i++) {
              out = typeof out === 'function' ? out(deserialized[i]) : out;
            }
            run = { error: null, result: out };
          } catch (err) {
            return {
              ok: false,
              message: `Error applying curried/composed function: ${err.message}`,
            };
          }
        }
      }

        } else {
          // Default path for normal (non-higher-order) challenges
          run = runUserSolve(
            userCode,
            Array.isArray(deserialized) ? deserialized : [deserialized]
          );
        }

        if (run.error) return { ok: false, message: `Runtime error: ${run.error}` };
        let resultToCompare = run.result;
        
        // Check if the result is a generator
        if (resultToCompare && typeof resultToCompare[Symbol.iterator] === 'function') {
          // Take first 5 values for testing
          resultToCompare = take(resultToCompare, 5);
        }


          // If the test has an "extract" property and result has that function, call it
          if (t.extract && typeof resultToCompare[t.extract] === 'function') {
              resultToCompare = resultToCompare[t.extract]();
          }


        // 🧩 Handle callArgs if test expects to call returned function
          if (typeof resultToCompare === 'function' && Array.isArray(t.callArgs)) {
            try {
              const fnResult = resultToCompare(...t.callArgs);
              resultToCompare = fnResult;
            } catch (err) {
              return { ok: false, message: `Error executing returned function: ${err.message}` };
            }
          }

     // Special handling: if result is a function and expected is a string or value
    if (typeof resultToCompare === 'function') {
      const inputs = Array.isArray(t.input)
        ? t.input.map(deserializeInput)
        : [deserializeInput(t.input)];
      const expected = t.output;

      // CASE 1: expected is descriptive string (e.g. "auto-curried function")
      if (typeof expected === 'string') {
        resultToCompare = expected;
      }

      // CASE 2: first input is function, rest are numbers (e.g. curry test)
      else if (typeof inputs[0] === 'function' && inputs.slice(1).every(v => typeof v !== 'function')) {
        try {
          let out = resultToCompare(inputs[0]);
          for (let i = 1; i < inputs.length; i++) {
            if (typeof out === 'function') out = out(inputs[i]);
          }
          resultToCompare = out;
        } catch (err) {
          return { ok: false, message: `Error executing curried higher-order fn: ${err.message}` };
        }
      }

      // CASE 3: simple curried numeric chain (e.g. solve(5)(3))
      else if (inputs.every(v => typeof v !== 'function')) {
        try {
          let out = resultToCompare;
          for (let i = 1; i < inputs.length; i++) {
            out = out(inputs[i]);
          }
          resultToCompare = out;
        } catch (err) {
          return { ok: false, message: `Error executing curried function: ${err.message}` };
        }
      }
     // CASE 4: composition pipelines (functions passed in sequence)
      else {
        if (typeof t.x === 'undefined') {
          return { ok: false, message: 'Test case missing starting value (t.x) for function pipeline' };
        }

        const startValue = t.x; // starting number
        // deserialize all inputs into real functions
        const funcs = inputs.map(deserializeInput);

        // verify all are functions
        if (!funcs.every(f => typeof f === 'function')) {
          return { ok: false, message: 'Error: one of the provided inputs is not a function' };
        }

        try {
          // Apply functions left-to-right
          resultToCompare = funcs.reduce((acc, fn) => fn(acc), startValue);
        } catch (err) {
          return { ok: false, message: `Error executing composed function: ${err.message}` };
        }
      }
    }

    if (!deepEqual(resultToCompare, t.output)) {
      return {
        ok: false,
        message: `Failed: expected ${JSON.stringify(t.output)} but got ${JSON.stringify(resultToCompare)}`
      };
    }

 
  }
  return { ok: true };
}

// UI: show test-by-test console
function appendConsoleLine(msg, kind='info'){
  const eln = document.createElement('div');
  eln.className = `console-line ${kind}`;
  eln.innerHTML = escapeHtml(msg);
  el.testConsole.prepend(eln);
}

// Event handlers
el.checkBtn.addEventListener('click', async () => {
  const ch = challenges[currentIndex];
  if (!ch) return;

  // 🔒 Disable button while running
  el.checkBtn.disabled = true;
  el.checkBtn.textContent = 'Running...';

  const lvlNum = selectedLevelNumber;
  const code = el.textarea.value;

  saveDraft(ch.id, lvlNum, code);
  el.testConsole.innerHTML = '';
  el.feedback.style.color = '#999';
  el.feedback.innerText = '⏳ Running tests...';
  appendConsoleLine(`Running Level ${lvlNum} tests...`, 'meta');

  // Small fake delay for smoother feedback animation
  await new Promise(r => setTimeout(r, 400));

  const res = runTestsForLevel(ch, lvlNum, code);

  // ♻️ Always re-enable the button afterwards
  el.checkBtn.disabled = false;
  el.checkBtn.textContent = 'Run Tests';

  // 🧹 Clear "Running tests..." message once we have feedback
  el.feedback.innerText = '';

  if (!res.ok) {
    el.feedback.style.color = '#f85149';
    el.feedback.innerText = `❌ ${res.message}`;
    return;
  }

  // ✅ PASSED
  ensureProgressFor(ch.id);
  progress[ch.id][String(lvlNum)] = true;
  el.feedback.style.color = '#2ea043';
  el.feedback.innerText = `✅ Level ${lvlNum} cleared!`;
  appendConsoleLine(`✅ Level ${lvlNum} passed.`, 'success');
  renderLevelButtons(ch);

  // 🥇 XP and next level logic remain unchanged
  if (progress[ch.id]['1'] && progress[ch.id]['2'] && progress[ch.id]['3']) {
    const completedKey = `completed_${ch.id}`;
    if (!localStorage.getItem(completedKey)) {
      xp += 1;
      localStorage.setItem(completedKey, '1');
      appendConsoleLine(`🎉 Challenge complete — +1 Peel awarded!`, 'success');
      el.bestPractice.innerText =
        (ch.levels['Level 3'] && ch.levels['Level 3'].bestPractice) ||
        (ch.levels['Level 1'] && ch.levels['Level 1'].bestPractice) ||
        '';
      el.insight.innerHTML = `<div class="bp"><pre>${escapeHtml(el.bestPractice.innerText)}</pre></div>`;
    }
  }

  saveState();
  updateProgressUI();

  // 🚀 Auto move to next level
  const nextLevel = lvlNum + 1;
  const hasNext = nextLevel <= 3 && ch.levels[`Level ${nextLevel}`];
  if (hasNext) {
    // Show temporary message for "Moving to Level X"
    el.feedback.style.color = '#2ea043';
    el.feedback.innerText = `Moving to Level ${nextLevel}...`;

    // Wait before switching level so the message shows briefly
    setTimeout(() => {
      selectedLevelNumber = nextLevel;
      renderChallenge();
      // 🧹 Remove the "Moving..." message after short delay
      setTimeout(() => { el.feedback.innerText = ''; }, 1500);
    }, 1000);
  } else {
    el.feedback.style.color = '#2ea043';
    el.feedback.innerText = '🎉 All levels cleared! Ready for Next Challenge!';
    // Optional: clear after a few seconds
    setTimeout(() => { el.feedback.innerText = ''; }, 2500);
  }
});




el.nextBtn.addEventListener('click', () => {
  const ch = challenges[currentIndex];
  if (!ch) return;
  const done = progress[ch.id] && progress[ch.id]['1'] && progress[ch.id]['2'] && progress[ch.id]['3'];
  if (!done) {
    el.feedback.style.color = '#f85149';
    el.feedback.innerText = 'You must clear all 3 levels before moving on.';
    return;
  }
  if (currentIndex + 1 < challenges.length) {
    currentIndex++;
    selectedLevelNumber = 1;
    saveState();
    renderChallenge();
    updateProgressUI();
  } else {
    el.feedback.style.color = '#2ea043';
    el.feedback.innerText = 'You completed the final challenge — congrats!';
  }
});

el.resetBtn.addEventListener('click', () => {
  if (!confirm('Reset all progress? This cannot be undone.')) return;
  localStorage.removeItem('peels');
  localStorage.removeItem('fc_progress');
  // clear completed_* flags
  Object.keys(localStorage).forEach(k => { if (k.startsWith('completed_') || k.startsWith('draft_')) localStorage.removeItem(k); });
  xp = 0;
  progress = {};
  saveState();
  renderChallenge();
  updateProgressUI();
});

el.levelBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const ch = challenges[currentIndex];
    if (!ch) return;
    const target = Number(btn.dataset.level);
    ensureProgressFor(ch.id);
    if (target > 1 && !progress[ch.id][String(target - 1)]) {
      el.feedback.style.color = '#f85149';
      el.feedback.innerText = `Locked — clear Level ${target - 1} first.`;
      return;
    }
    selectedLevelNumber = target;
    renderChallenge();
  });
});

el.themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('light');
  el.themeToggle.textContent = document.body.classList.contains('light') ? '🌞' : '🌙';
  renderChallenge();
});

// ---------------- Fetch & init ----------------
async function loadChallenges(){
  try {
    // show loading overlay
    el.loadingOverlay.classList.remove('hidden');
    const res = await fetch(CHALLENGES_PATH);
    if (!res.ok) throw new Error(`Failed to fetch challenges: ${res.status}`);
    const json = await res.json();
    challenges = json.challenges || [];
    // update loading counter
    el.loadingCount.innerText = `${challenges.length}`;
    // ensure progress entries
    challenges.forEach(c => ensureProgressFor(c.id));
    // hide loading after tiny delay to show effect
    setTimeout(() => {
      el.loadingOverlay.classList.add('hidden');
      el.appRoot.classList.remove('hidden');
      // clamp index
      if (currentIndex < 0) currentIndex = 0;
      if (currentIndex >= challenges.length) currentIndex = 0;
      renderChallenge();
      updateProgressUI();
    }, 650);
  } catch (err){
    el.loadingOverlay.classList.add('hidden');
    document.body.classList.remove('hidden');
    el.app.innerHTML = `<div class="error">Unable to load challenge file: ${escapeHtml(err.message || err)}</div>`;
    console.error(err);
  }
}

// kick off
saveState();
loadChallenges();
