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
    app.innerHTML = '';
    question.innerText = '🎉 All challenges completed!';
    feedback.style.color = '#2ea043';
    feedback.innerText = '✅ You finished all challenges!';
    progressBar.style.width = '100%';
    progressText.innerText = '100% completed';
    return;
  }

  const challenge = challenges[current];

  // Reset challenge UI
  app.innerHTML = '';
  explanation.innerText = '';
  userAnswer.value = '';
  question.innerText = challenge.question;

  // Random theme per challenge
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

  // Clear feedback for new challenge
  if (!feedback.innerText.includes('⚠️')) {
    feedback.innerText = '';
  }
}

// Update progress bar
function updateProgressBar() {
  const percent = (xp / challenges.length) * 100;
  const safePercent = Math.min(percent, 100); // avoid overflow
  progressBar.style.width = safePercent + '%';
  if (progressText)
    progressText.innerText = `${Math.round(safePercent)}% completed`;
}

// Check answer
document.getElementById('check-btn').addEventListener('click', () => {
  const userAnswer = document.getElementById('user-answer').value.trim();
  const feedback = document.getElementById('feedback');
  const explanation = document.getElementById('explanation');
  const challenge = challenges[current];

  if (!challenge) return; // safety guard

  if (userAnswer === '') {
    feedback.style.color = '#f85149';
    feedback.innerText = '⚠️ Please type your answer before checking!';
    return;
  }

  if (userAnswer === challenge.answer) {
    // ✅ Increment XP until full completion
    if (xp < challenges.length) xp += 1;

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
document.getElementById('next-btn').addEventListener('click', () => {
  const feedback = document.getElementById('feedback');
  const userAnswer = document.getElementById('user-answer').value.trim();
  const challenge = challenges[current];

  if (current >= challenges.length) {
    feedback.style.color = '#2ea043';
    feedback.innerText = '🎉 You already completed all challenges!';
    return;
  }

  if (userAnswer === '') {
    feedback.style.color = '#f85149';
    feedback.innerText = '⚠️ You must type an answer before proceeding!';
    return;
  }

  if (userAnswer !== challenge.answer) {
    feedback.style.color = '#f85149';
    feedback.innerText = '⚠️ You must pass the current challenge before moving on!';
    return;
  }

  // ✅ Stop at last challenge
  if (current + 1 >= challenges.length) {
    feedback.style.color = '#2ea043';
    feedback.innerText = '🎉 All challenges completed!';
    progressBar.style.width = '100%';
    progressText.innerText = '100% completed';
    current = challenges.length;
    localStorage.setItem('currentChallengeIndex', current);
    return;
  }

  // Proceed to next challenge
  current += 1;
  localStorage.setItem('currentChallengeIndex', current);
  showChallenge();
  updateProgressBar();
});

// Theme toggle (light/dark)
themeToggle.addEventListener('click', () => {
  body.classList.toggle('light');
  const isLight = body.classList.contains('light');
  themeToggle.textContent = isLight ? '🌞' : '🌙';
  showChallenge();
});

// Initialize
loadChallenges();
