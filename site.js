for (const form of document.querySelectorAll('form[data-endpoint]')) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const status = form.querySelector('.status');
    const button = form.querySelector('button');
    const fields = new FormData(form);
    const data = Object.fromEntries(fields);
    const isAnalyst = form.dataset.endpoint === 'analyst-application';
    data.consent = fields.has('consent');
    status.classList.remove('error');

    if (isAnalyst) {
      data.profile_consent = fields.has('profile_consent');
      data.preferred_sectors = fields.getAll('preferred_sectors');
      if (!data.preferred_sectors.length) {
        status.classList.add('error');
        status.textContent = 'Select at least one sector.';
        return;
      }
    }

    button.disabled = true;
    status.textContent = 'Submitting…';
    try {
      const response = await fetch('/api/' + form.dataset.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error || 'Unable to submit the form. Please try again.');
      }
      form.reset();
      status.textContent = isAnalyst
        ? 'Application received. TodayZ will review your profile before it appears in the directory.'
        : 'Thank you. Your research request has been received.';
    } catch (error) {
      status.classList.add('error');
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

function profileCard(profile) {
  const card = document.createElement('article');
  card.className = 'directory-card';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');
  avatar.textContent = profile.full_name.trim().split(/\s+/).slice(0, 2)
    .map((name) => Array.from(name)[0]).join('').toUpperCase();

  const photo = document.createElement('img');
  photo.alt = '';
  photo.loading = 'lazy';
  photo.referrerPolicy = 'no-referrer';
  photo.addEventListener('error', () => photo.remove(), { once: true });
  photo.src = profile.photo_url;
  avatar.append(photo);

  const name = document.createElement('h3');
  name.textContent = profile.full_name;
  const expertise = document.createElement('p');
  expertise.textContent = profile.expertise;

  const linkedin = document.createElement('a');
  linkedin.href = profile.linkedin_url;
  linkedin.textContent = 'LinkedIn profile';
  linkedin.setAttribute('aria-label', 'LinkedIn profile for ' + profile.full_name);
  linkedin.target = '_blank';
  linkedin.rel = 'noopener noreferrer';

  card.append(avatar, name, expertise, linkedin);
  return card;
}

async function loadDirectory(directory, status) {
  try {
    const response = await fetch('/api/analysts');
    if (!response.ok) throw new Error();
    const { profiles } = await response.json();
    if (!profiles.length) {
      status.textContent = 'No analyst profiles have been published yet.';
      return;
    }
    directory.replaceChildren(...profiles.map(profileCard));
    status.hidden = true;
  } catch {
    status.textContent = 'Analyst profiles are temporarily unavailable. Please check back later.';
  }
}

const directory = document.querySelector('#analyst-directory');
if (directory) loadDirectory(directory, document.querySelector('#directory-status'));
