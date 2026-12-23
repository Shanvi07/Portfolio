// One page per project, filled from site.json: /project.html?p=<slug>
import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/instrument-sans';
import './styles/base.css';
import './styles/sections.css';
import './styles/contact.css';
import './styles/project.css';
import site from './data/site.json';
import { mockup } from './mockups.js';
import { setupTheme } from './theme.js';

const slug = new URLSearchParams(location.search).get('p');
const index = site.projects.findIndex((p) => p.slug === slug);
const root = document.getElementById('project');

if (index === -1) {
  document.title = 'Project not found · Shanvi Pandey';
  root.innerHTML = `
    <h1 class="heading">Not found.</h1>
    <p class="muted">That project doesn't exist. <a href="/#projects">See all projects</a>.</p>`;
} else {
  const p = site.projects[index];
  document.title = `${p.name} · Shanvi Pandey`;
  document.querySelector('meta[name="description"]').content = p.line;

  // A story section only shows once it has been written in site.json.
  const story = [
    ['The hard part', p.challenge],
    ['What I learned', p.learned],
  ]
    .filter(([, text]) => text)
    .map(([title, text]) => `<section class="detail-block"><h2>${title}</h2><p>${text}</p></section>`)
    .join('');

  root.innerHTML = `
    <header class="detail-head">
      <p class="label">— ${p.type}${p.year ? ` · ${p.year}` : ''}</p>
      <h1 class="heading detail-title">${p.name}</h1>
      <p class="detail-line">${p.line}</p>
      ${p.result ? `<p class="card-result">${p.result}</p>` : ''}
      <div class="card-links">
        <a class="btn btn-primary" href="${p.demo}" target="_blank" rel="noopener">Live demo <span class="btn-arrow" aria-hidden="true">↗</span></a>
        <a class="btn btn-outline" href="${p.github}" target="_blank" rel="noopener">View code</a>
      </div>
    </header>
    <figure class="detail-mock">${mockup(p.mockup)}</figure>
    <div class="detail-body">
      <section class="detail-block">
        <h2>What I built</h2>
        <ul class="detail-points">${p.points.map((t) => `<li>${t}</li>`).join('')}</ul>
      </section>
      ${story}
      <aside class="detail-block detail-tech">
        <h2>Built with</h2>
        <ul class="card-tech">${p.tech.map((t) => `<li>${t}</li>`).join('')}</ul>
      </aside>
    </div>`;

  const prev = site.projects[(index - 1 + site.projects.length) % site.projects.length];
  const next = site.projects[(index + 1) % site.projects.length];
  document.getElementById('detail-next').innerHTML = `
    <a href="/project.html?p=${prev.slug}"><span class="muted">← Previous</span><strong>${prev.name}</strong></a>
    <a href="/project.html?p=${next.slug}"><span class="muted">Next →</span><strong>${next.name}</strong></a>`;
}

setupTheme();
document.getElementById('year').textContent = new Date().getFullYear();
