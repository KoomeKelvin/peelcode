import { createCodeShot } from '/node_modules/codeshoot/dist/codeshoot.js';
import '/node_modules/codeshoot/dist/style.css';

let challenges = [];
let current = Number(localStorage.getItem('currentChallengeIndex')) || 0;
let xp = parseInt(localStorage.getItem('peels')) || 0;

const xpDisplay = document.getElementById('xp-display');
const themeToggle = document.getElementById('theme-toggle');
const body = document.body;

const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

const checkBtn = document.getElementById('check-btn');
const nextBtn = document.getElementById('next-btn');

xpDisplay.innerText = `Peels: ${xp}`;

// Array of available CodeShoot themes
const themes = [
  'okaida', 'default', 'coy', 'funky', 'okadia',
  'tomorrow', 'solarized', 'twilight', 'dark'
];

// Pick a random theme
function getRandomTheme() {
  const index = Math.floor(Math.random() * themes.length);
  return themes[index];
}

// Load challenges from JSON
async function loadChallenges() {
  const res = await fetch('/closure/challenges.json');
  challenges = await res.json();

  // ✅ Clamp XP and current index to valid range once challenges are known
  if (xp > challenges.length) xp = challenges.length;
  if (current > challenges.length) current = challenges.length - 1;
  if (current < 0) current = 0;

  localStorage.setItem('peels', xp);
  localStorage.setItem('currentChallengeIndex', current);

  xpDisplay.innerText = `Peels: ${xp}`;
  showChallenge();
  updateProgressBar();
}

// Show current challenge
function showChallenge() {
  const app = document.getElementById('app');
  const feedback = document.getElementById('feedback');
  const explanation = document.getElementById('explanation');
  const userAnswer = document.getElementById('user-answer');
  const question = document.getElementById('question');

  // ✅ Handle end of challenges gracefully
  if (current >= challenges.length) {
    checkBtn.style.display = 'none';
    nextBtn.style.display = 'none';
    userAnswer.style.display = 'none';

    app.innerHTML = `
      <div style="text-align:center; padding:40px;">
        <h2 style="color:#2ea043;">🎉 Congratulations!</h2>
        <p>You’ve completed all ${challenges.length} challenges!</p>
        <button id="restart-btn" style="margin-top:20px; padding:8px 16px; border-radius:8px; background:#2ea043; color:white; border:none; cursor:pointer;">
          Restart
        </button>
      </div>
    `;

    feedback.style.color = '#2ea043';
    feedback.innerText = '✅ You finished all challenges!';
    progressBar.style.width = '100%';
    progressText.innerText = '100% completed';

    document
      .getElementById('restart-btn')
      .addEventListener('click', resetProgress);
    return;
  }

  checkBtn.style.display = 'inline-block';
  nextBtn.style.display = 'inline-block';
  userAnswer.style.display = 'block';

  const challenge = challenges[current];

  app.innerHTML = '';
  explanation.innerText = '';
  userAnswer.value = '';
  question.innerText = challenge.question;

  const selectedTheme = body.classList.contains('light')
    ? 'default'
    : getRandomTheme();

  createCodeShot({
    code: challenge.code,
    title: challenge.title,
    language: 'javascript',
    theme: selectedTheme,
    container: app,
    enableDownload: true,
    enableCopy: true,
    enableFocus: true,
    enableInput: true,
    enablePaste: true
  });

  if (!feedback.innerText.includes('⚠️')) {
    feedback.innerText = '';
  }
}

// ✅ Always clamp XP and progress
function updateProgressBar() {
  const safeXp = Math.min(xp, challenges.length);
  const percent =
    challenges.length > 0 ? (safeXp / challenges.length) * 100 : 0;
  const safePercent = Math.min(percent, 100);
  progressBar.style.width = safePercent + '%';
  if (progressText)
    progressText.innerText = `${Math.round(safePercent)}% completed`;
}

// ✅ Fixed XP increment logic
checkBtn.addEventListener('click', () => {
  const userAnswer = document.getElementById('user-answer').value.trim();
  const feedback = document.getElementById('feedback');
  const explanation = document.getElementById('explanation');
  const challenge = challenges[current];

  if (!challenge) return;

  if (userAnswer === '') {
    feedback.style.color = '#f85149';
    feedback.innerText = '⚠️ Please type your answer before checking!';
    return;
  }

  if (userAnswer === challenge.answer) {
    // ✅ sync XP with completed challenge index
    if (xp < current + 1) xp = current + 1;

    feedback.style.color = '#2ea043';
    feedback.innerText = '✅ Correct! +1 Peel';
    localStorage.setItem('peels', xp);
    xpDisplay.innerText = `Peels: ${xp}`;
    updateProgressBar();
  } else {
    feedback.style.color = '#f85149';
    feedback.innerText = '❌ Incorrect. Try again!';
  }

  explanation.innerText = challenge.explanation;
});

// Next challenge
nextBtn.addEventListener('click', () => {
  const feedback = document.getElementById('feedback');
  const userAnswer = document.getElementById('user-answer').value.trim();
  const challenge = challenges[current];

  if (current >= challenges.length) {
    showChallenge();
    return;
  }

  if (userAnswer === '') {
    feedback.style.color = '#f85149';
    feedback.innerText = '⚠️ You must type an answer before proceeding!';
    return;
  }

  if (userAnswer !== challenge.answer) {
    feedback.style.color = '#f85149';
    feedback.innerText =
      '⚠️ You must pass the current challenge before moving on!';
    return;
  }

  if (current + 1 >= challenges.length) {
    current = challenges.length;
    localStorage.setItem('currentChallengeIndex', current);
    updateProgressBar();
    showChallenge();
    return;
  }

  current += 1;
  localStorage.setItem('currentChallengeIndex', current);
  showChallenge();
  updateProgressBar();
});

// 🔄 Restart progress
function resetProgress() {
  localStorage.removeItem('peels');
  localStorage.removeItem('currentChallengeIndex');
  xp = 0;
  current = 0;
  xpDisplay.innerText = `Peels: 0`;
  updateProgressBar();
  showChallenge();
}

// Theme toggle (light/dark)
themeToggle.addEventListener('click', () => {
  body.classList.toggle('light');
  const isLight = body.classList.contains('light');
  themeToggle.textContent = isLight ? '🌞' : '🌙';
  showChallenge();
});

// Initialize
loadChallenges();
