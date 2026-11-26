export function initComparison() {
  const section = document.querySelector('#comparison');
  if (!section) return;

  const before = section.querySelector('[data-before]');
  const after = section.querySelector('[data-after]');
  const range = section.querySelector('input[type="range"]');
  const frame = section.querySelector('.comparison');
  const beforeFile = import.meta.env.VITE_BEFORE_IMAGE;
  const afterFile = import.meta.env.VITE_AFTER_IMAGE;
  const validFilename = /^[\w.-]+\.(avif|webp|jpe?g|png)$/i;
  if (!validFilename.test(beforeFile ?? '') || !validFilename.test(afterFile ?? '') || beforeFile === afterFile) return;
  const base = import.meta.env.BASE_URL + 'images/';
  before.src = base + beforeFile;
  after.src = base + afterFile;

  function update() {
    frame.style.setProperty('--boundary', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + '% before wash');
  }

  Promise.all([before.decode(), after.decode()]).then(() => {
    update();
    range.addEventListener('input', update);
    section.hidden = false;
  }).catch(() => {});
}
