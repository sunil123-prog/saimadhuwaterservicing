import { businessTime, closing, opening, reviewsUrl, whatsappConfirmed, whatsappUrl } from './business.js';

const displayDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', dateStyle: 'long' });
const displayTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC', hour: 'numeric', minute: '2-digit', hour12: true,
});

function indianMobile(value) {
  const digits = value.replace(/[\s()-]/g, '');
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
  return match ? '+91 ' + match[1] : '';
}

function setFieldError(field, message, form) {
  const error = form.querySelector('[data-error="' + field.name + '"]');
  if (!error) return;

  error.textContent = message;
  error.hidden = !message;
  error.id ||= 'booking-error-' + field.name;
  if (message) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
  } else {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
}

export function initBooking(openDialog) {
  const dialog = document.querySelector('#booking-dialog');
  const form = dialog.querySelector('#booking-form');
  const output = dialog.querySelector('#booking-output');
  const summary = dialog.querySelector('#booking-summary');
  const copy = dialog.querySelector('#copy-booking');
  const status = dialog.querySelector('#booking-status');
  const whatsapp = dialog.querySelector('#booking-whatsapp');
  const fields = Object.fromEntries(
    ['name', 'mobile', 'vehicle', 'service', 'date', 'time', 'message']
      .map((name) => [name, form.elements.namedItem(name)]),
  );

  form.noValidate = true;

  function clearOutput() {
    output.hidden = true;
    whatsapp.hidden = true;
    whatsapp.removeAttribute('href');
    status.textContent = '';
  }

  document.querySelectorAll('[data-book]').forEach((opener) => {
    opener.addEventListener('click', (event) => {
      event.preventDefault();
      fields.date.min = businessTime().date;
      if (opener.dataset.vehicle) fields.vehicle.value = opener.dataset.vehicle;
      if (opener.dataset.service) fields.service.value = opener.dataset.service;
      Object.values(fields).forEach((field) => setFieldError(field, '', form));
      clearOutput();
      openDialog(dialog, opener);
    });
  });

  form.addEventListener('input', (event) => {
    setFieldError(event.target, '', form);
    if (!output.hidden) clearOutput();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const now = businessTime();
    fields.date.min = now.date;
    const name = fields.name.value.trim();
    const mobile = indianMobile(fields.mobile.value);
    const date = fields.date.value;
    const time = fields.time.value;
    const message = fields.message.value.trim();

    const errors = {
      name: name ? '' : 'Enter your name.',
      mobile: mobile ? '' : 'Enter a valid 10-digit Indian mobile number.',
      vehicle: fields.vehicle.value ? '' : 'Choose a vehicle type.',
      service: fields.service.value ? '' : 'Choose a service.',
      date: date ? '' : 'Choose a preferred date.',
      time: time ? '' : 'Choose a preferred time.',
    };
    if (date && fields.date.validity.rangeUnderflow) errors.date = 'Choose today or a future date in India.';
    if (time && (time < opening || time > closing)) {
      errors.time = 'Choose a time between 6:00 AM and 7:00 PM IST.';
    } else if (time && date === now.date && time < now.time) {
      errors.time = 'Choose a time later today or select a future date.';
    }

    Object.entries(errors).forEach(([field, error]) => setFieldError(fields[field], error, form));
    const firstError = Object.keys(errors).find((field) => errors[field]);
    if (firstError) {
      clearOutput();
      fields[firstError].focus();
      return;
    }

    const request = [
      'Hello Sai Venkata Madhu Water Servicing Center,',
      '',
      'I would like to request a vehicle wash.',
      'Name: ' + name,
      'Mobile: ' + mobile,
      'Vehicle: ' + fields.vehicle.selectedOptions[0].textContent.trim(),
      'Service: ' + fields.service.selectedOptions[0].textContent.trim(),
      'Preferred date: ' + displayDate.format(fields.date.valueAsDate),
      'Preferred time: ' + displayTime.format(new Date('2000-01-01T' + time + ':00Z')) + ' IST',
    ];
    if (message) request.push('Additional details: ' + message);
    request.push('', 'Please let me know if this time is available. Thank you.');

    summary.value = request.join('\n');
    output.hidden = false;
    if (whatsappConfirmed) {
      whatsapp.href = whatsappUrl + '?text=' + encodeURIComponent(summary.value);
      whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer';
      whatsapp.hidden = false;
      status.textContent = 'Review your details before sending your booking request.';
    } else {
      status.textContent = 'Your request details are ready. Call the centre to check availability.';
    }
    summary.focus();
  });

  copy.addEventListener('click', async () => {
    const request = summary.value;
    try {
      await navigator.clipboard.writeText(request);
      if (!output.hidden && summary.value === request) status.textContent = 'Booking details copied.';
    } catch {
      if (!output.hidden && summary.value === request) {
        summary.focus();
        summary.select();
        status.textContent = 'Copy the selected booking details from the text box.';
      }
    }
  });
}

export function initReviews(openDialog) {
  const dialog = document.querySelector('#review-dialog');
  const action = dialog.querySelector('#review-continue');
  const status = dialog.querySelector('#review-selection');
  const ratings = [...dialog.querySelectorAll('input[name="rating"]')];

  function updateSelection() {
    const count = Number(ratings.find((rating) => rating.checked)?.value || 0);
    action.disabled = count === 0;
    status.textContent = count
      ? 'Selected ' + count + (count === 1 ? ' star.' : ' stars.') + ' You can post your rating on Google.'
      : 'Choose a star rating to continue.';
  }

  document.querySelectorAll('[data-review]').forEach((opener) => {
    opener.addEventListener('click', (event) => {
      event.preventDefault();
      updateSelection();
      openDialog(dialog, opener);
    });
  });

  ratings.forEach((rating) => rating.addEventListener('change', updateSelection));
  action.addEventListener('click', () => window.open(reviewsUrl, '_blank', 'noopener,noreferrer'));
}
