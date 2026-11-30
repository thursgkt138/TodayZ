import { refreshMilestones } from './milestones.js';

const form = document.querySelector('#request-form');
const researchType = form.elements.namedItem('research_type');
const message = document.querySelector('#message');
const confirmation = document.querySelector('#confirmation');

for (const link of document.querySelectorAll('[data-research-type]')) {
  link.addEventListener('click', () => {
    researchType.value = link.dataset.researchType;
  });
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button');
  button.disabled = true;
  message.classList.remove('error');
  message.textContent = 'Submitting your request…';

  try {
    const request = Object.fromEntries(new FormData(form));
    request.consent = form.elements.namedItem('consent').checked;
    const response = await fetch('/api/research-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.reference || !result.tracking) {
      throw new Error(result.error || 'We couldn’t submit your request. Please try again.');
    }

    if (Number.isSafeInteger(result.queue_number) && result.queue_number > 0) {
      document.querySelector('#queue-value').textContent = '#' + result.queue_number;
      document.querySelector('#queue-number').hidden = false;
    }
    document.querySelector('#reference').textContent = 'Request reference: ' + result.reference;
    document.querySelector('#tracking').href = result.tracking;
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.querySelector('h3').focus();
    void refreshMilestones();
  } catch (error) {
    message.classList.add('error');
    message.textContent = error instanceof TypeError
      ? 'Check your connection and try submitting again.'
      : error.message;
  } finally {
    button.disabled = false;
  }
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        reveal.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });

  for (const section of document.querySelectorAll('[data-reveal]')) {
    reveal.observe(section);
  }
}
