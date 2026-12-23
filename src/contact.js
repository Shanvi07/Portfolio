// Everything interactive in the Contact section.
const $ = (id) => document.getElementById(id);

export function setupContact({ email, linkedin, github, formspree }) {
  $('email-link').href = `mailto:${email}`;
  $('email-link').textContent = email;
  $('linkedin-link').href = linkedin;
  $('github-link').href = github;

  copyEmail(email);
  localTime();
  resumeCard();
  contactForm(formspree);
}

function copyEmail(email) {
  $('copy-email').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      await navigator.clipboard.writeText(email);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => (btn.textContent = 'Copy'), 1800);
  });
}

// "It's 4:12 pm in Bhopal" — updates every half minute.
function localTime() {
  const out = $('local-time');
  const status = $('talk-status');
  const fmt = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const hourFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false });
  const tick = () => {
    const now = new Date();
    const hour = Number(hourFmt.format(now));
    const night = hour >= 22 || hour < 8;
    out.textContent = `It's ${fmt.format(now).toLowerCase()} in Bhopal, India${night ? " · I'll reply in the morning" : ''}`;
    status.classList.toggle('is-night', night);
  };
  tick();
  setInterval(tick, 30_000);
}

// The résumé card: the arrow drops, then turns into a tick.
function resumeCard() {
  const card = $('resume-card');
  const meta = $('resume-meta');
  const original = meta.textContent;
  card.addEventListener('click', () => {
    card.classList.remove('is-done');
    card.classList.add('is-saving');
    setTimeout(() => {
      card.classList.replace('is-saving', 'is-done');
      meta.textContent = 'Downloaded · thank you!';
    }, 650);
    setTimeout(() => {
      card.classList.remove('is-done');
      meta.textContent = original;
    }, 3600);
  });
}

function contactForm(endpoint) {
  const form = $('contact-form');
  const status = $('form-status');
  const sent = $('form-sent');
  const message = form.elements.message;
  const count = $('char-count');
  const connected = !endpoint.includes('YOUR_FORM_ID');

  // Picking a topic gives the message box a matching prompt.
  form.querySelectorAll('input[name="topic"]').forEach((radio) =>
    radio.addEventListener('change', () => {
      message.placeholder = radio.dataset.hint;
      if (!message.value) message.focus({ preventScroll: true });
    })
  );

  message.addEventListener('input', () => {
    count.textContent = `${message.value.length} / ${message.maxLength}`;
  });

  const errorFor = (field) => field.parentElement.querySelector('.field-error');
  const check = (field) => {
    let msg = '';
    if (field.validity.valueMissing) msg = 'Please fill this in.';
    else if (field.validity.typeMismatch) msg = 'That email looks incomplete.';
    errorFor(field).textContent = msg;
    field.toggleAttribute('aria-invalid', !!msg);
    return !msg;
  };
  ['name', 'email', 'message'].forEach((n) => {
    const field = form.elements[n];
    field.addEventListener('input', () => field.hasAttribute('aria-invalid') && check(field));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fields = ['name', 'email', 'message'].map((n) => form.elements[n]);
    const ok = fields.map(check).every(Boolean);
    if (!ok) {
      fields.find((f) => f.hasAttribute('aria-invalid'))?.focus();
      return;
    }

    const btn = form.querySelector('.send-btn');
    btn.disabled = true;
    btn.classList.add('is-sending');
    status.textContent = 'Sending…';

    try {
      if (connected) {
        const res = await fetch(endpoint, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) throw new Error('Form service error');
      } else if (import.meta.env.DEV) {
        // Not connected yet: in development, pretend so the thank-you state can be checked.
        await new Promise((r) => setTimeout(r, 700));
      } else {
        throw new Error('Form not connected');
      }
      const first = form.elements.name.value.trim().split(/\s+/)[0];
      $('sent-text').textContent = `Thanks, ${first}! I'll get back to you soon.`;
      form.reset();
      count.textContent = `0 / ${message.maxLength}`;
      status.textContent = '';
      form.hidden = true;
      sent.hidden = false;
      sent.classList.remove('play');
      void sent.offsetWidth;
      sent.classList.add('play');
    } catch {
      status.textContent = 'Something went wrong. Please email me instead.';
    } finally {
      btn.disabled = false;
      btn.classList.remove('is-sending');
    }
  });

  $('send-another').addEventListener('click', () => {
    sent.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
}
