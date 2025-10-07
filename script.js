// Optional: use your codeshoot package later for live code previews
// import { createCodeShot } from 'codeshoot';

document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('click', () => {
    const topic = card.dataset.topic;
    // Redirect to a topic page (later you’ll have closures.html, etc.)
    window.location.href = `/peel/${topic}/index.html`;
  });
});
