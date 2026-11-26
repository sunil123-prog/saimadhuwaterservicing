export const whatsappConfirmed = import.meta.env.VITE_WHATSAPP_CONFIRMED === 'true';
export const whatsappUrl = 'https://wa.me/917095854216';
export const reviewsUrl = 'https://maps.app.goo.gl/oSJbvDfJCtVfBLnG8';
export const opening = '06:00';
export const closing = '19:00';

const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function businessTime() {
  const parts = Object.fromEntries(clock.formatToParts().map(({ type, value }) => [type, value]));
  return {
    year: parts.year,
    date: [parts.year, parts.month, parts.day].join('-'),
    time: [parts.hour, parts.minute].join(':'),
  };
}

export function initBusiness() {
  const status = document.querySelector('#open-status');
  const year = document.querySelector('#copyright-year');

  function update() {
    const { time, year: currentYear } = businessTime();
    const open = time >= opening && time < closing;
    status.dataset.open = String(open);
    status.textContent = open ? 'Open now' : 'Closed now';
    status.hidden = false;
    year.textContent = currentYear;
  }

  update();
  setInterval(update, 30_000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) update();
  });

  if (!whatsappConfirmed) return;
  document.querySelectorAll('[data-whatsapp]').forEach((link) => {
    link.href = whatsappUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.hidden = false;
  });
}
