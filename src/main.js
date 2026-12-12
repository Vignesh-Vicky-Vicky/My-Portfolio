import './styles/main.css';
import { PROFILE } from './data/profile.js';
import { PortfolioScene } from './scene/PortfolioScene.js';

const $ = (sel, parent = document) => parent.querySelector(sel);
const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));

/* ---------- Populate Dynamic Content ---------- */
function renderStats() {
  const container = $('#stats-grid');
  container.innerHTML = PROFILE.stats
    .map(
      (s) => `
      <div class="stat-card glass-card">
        <div class="stat-value text-gradient">${s.value}</div>
        <div class="stat-label">${s.label}</div>
      </div>`
    )
    .join('');
}

function renderTimeline() {
  const container = $('#timeline-stack');
  container.innerHTML = PROFILE.timeline
    .map(
      (item) => `
      <article class="timeline-card glass-card reveal" data-accent="${item.accent}">
        <div>
          <div class="timeline-period">${item.period}</div>
          <div class="timeline-company">${item.company}</div>
        </div>
        <div>
          <h3 class="timeline-role">${item.role}</h3>
          <p class="timeline-summary">${item.summary}</p>
          <ul class="timeline-highlights">
            ${item.highlights.map((h) => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      </article>`
    )
    .join('');
}

function renderSkills() {
  const container = $('#skills-grid');
  container.innerHTML = PROFILE.skills
    .map(
      (skill) => `
      <div class="skill-card glass-card reveal" data-category="${skill.category}" style="--lvl: ${skill.level}%">
        <div class="skill-top">
          <span class="skill-name">${skill.name}</span>
          <span class="skill-pct">${skill.level}%</span>
        </div>
        <div class="skill-bar"><div class="skill-bar-fill"></div></div>
        <p class="skill-detail">${skill.detail}</p>
      </div>`
    )
    .join('');
}

function renderProjects() {
  const container = $('#projects-grid');
  container.innerHTML = PROFILE.projects
    .map(
      (p) => `
      <button type="button" class="project-card glass-card reveal" data-project-id="${p.id}" style="--proj-accent: ${p.accent}">
        <div class="project-meta">
          <span class="project-index">${p.index} / CASE STUDY</span>
          <span>${p.year}</span>
        </div>
        <div>
          <h3>${p.title}</h3>
          <p class="project-subtitle">${p.subtitle}</p>
        </div>
        <span class="project-metric">${p.metric}</span>
        <div class="project-tags">
          ${p.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
        </div>
        <div class="project-cta-line">
          <span>Inspect Architecture</span>
          <span class="project-arrow">→</span>
        </div>
      </button>`
    )
    .join('');
}

function renderEducation() {
  const container = $('#education-grid');
  if (!container) return;
  container.innerHTML = PROFILE.education
    .map(
      (edu) => `
      <div class="edu-card glass-card">
        <div class="edu-year mono-label">${edu.year}</div>
        <h4>${edu.title}</h4>
        <div class="edu-inst">${edu.institution}</div>
        <p class="edu-detail">${edu.detail}</p>
      </div>`
    )
    .join('');
}

renderStats();
renderTimeline();
renderEducation();
renderSkills();
renderProjects();

$('#download-resume-btn')?.addEventListener('click', () => {
  showToast('Opening print-ready resume view…');
  setTimeout(() => window.print(), 260);
});

/* ---------- Toast Helper ---------- */
let toastTimer = null;
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ---------- Initialize 3D Scene ---------- */
let scene = null;
try {
  const canvas = $('#webgl-canvas');
  scene = new PortfolioScene(canvas);
} catch (err) {
  console.warn('WebGL initialization skipped:', err);
}

/* ---------- Light / Dark Theme ---------- */
const themeToggle = $('#theme-toggle');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme, animate) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add('theme-anim');
    setTimeout(() => root.classList.remove('theme-anim'), 500);
  }
  root.dataset.theme = theme;
  themeMeta?.setAttribute('content', theme === 'light' ? '#f4f5fb' : '#05060d');
  themeToggle?.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
  scene?.setTheme(theme);
}

applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', false);

themeToggle?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('theme', next);
  } catch {}
  applyTheme(next, true);
});

// Follow OS changes until the visitor picks a theme explicitly
window.matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', (e) => {
  let saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch {}
  if (!saved) applyTheme(e.matches ? 'light' : 'dark', true);
});

/* ---------- Dismiss Loader ---------- */
window.addEventListener('load', () => {
  setTimeout(() => {
    $('#loader-screen')?.classList.add('hidden');
  }, 420);
});
// Safety fallback in case load already fired
setTimeout(() => {
  $('#loader-screen')?.classList.add('hidden');
}, 1800);

/* ---------- Scroll Progress & HUD Telemetry ---------- */
const header = $('#site-header');
const hudChapter = $('#hud-chapter');
const hudPercent = $('#hud-percent');
const sections = $$('.story-section');
const railDots = $$('.rail-dot');
const navLinks = $$('.desktop-nav a');

/*
 * The 3D sculpture morphs exactly at real section boundaries (not at fixed % of page height),
 * so each shape lines up with its section no matter how tall the content gets on mobile.
 */
let boundaries = [];
let viewportH = window.innerHeight;
let maxScroll = 1;

// Document-space top, ignoring CSS transforms (reveal animations shift bounding rects)
function docTop(el) {
  let y = 0;
  while (el) {
    y += el.offsetTop;
    el = el.offsetParent;
  }
  return y;
}

function measureLayout() {
  viewportH = window.innerHeight;
  maxScroll = Math.max(1, document.documentElement.scrollHeight - viewportH);
  boundaries = sections.slice(1).map((s) => docTop(s));

  // Mobile anchors: the open area between the "CHAPTER 0X" label and the chapter title,
  // where the sculpture is centred and sized to fit
  if (scene) {
    // Centre sits at 40% of the open area (not 50%): shapes hug the chapter label, leaving room above the title
    const area = (top, bottom) => ({ c: top + (bottom - top) * 0.4, h: Math.max(80, bottom - top) });
    const heroInner = $('.hero-inner');
    const anchors = [area(docTop(sections[0]) + header.offsetHeight, docTop(heroInner))];
    sections.slice(1).forEach((s) => {
      const stage = s.querySelector('.stage');
      const first = stage?.firstElementChild;
      // stage label (::before) occupies roughly the first 30px; keep a small margin above the title
      anchors.push(stage && first ? area(docTop(stage) + 26, docTop(first) - 14) : area(docTop(s), docTop(s) + viewportH * 0.6));
    });
    scene.setAnchors(anchors);
  }
}

const smoothstep = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function morphForScroll(y) {
  const center = y + viewportH * 0.5;
  const span = viewportH * 0.7;
  return boundaries.reduce((m, b) => m + smoothstep((center - (b - span / 2)) / span), 0);
}

let lastProgressPct = -1;
function updateScroll() {
  const y = window.scrollY;
  const progress = Math.min(1, Math.max(0, y / maxScroll));

  const pct = Math.round(progress * 100);
  if (pct !== lastProgressPct) {
    lastProgressPct = pct;
    hudPercent.textContent = `${String(pct).padStart(2, '0')}%`;
  }
  header.classList.toggle('scrolled', y > 36);

  if (scene) {
    scene.setScrollState(morphForScroll(y), y);
  }
}

let scrollTicking = false;
window.addEventListener(
  'scroll',
  () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      updateScroll();
    });
  },
  { passive: true }
);

let lastWidth = window.innerWidth;
window.addEventListener(
  'resize',
  () => {
    // Ignore mobile address-bar height jitter; only re-measure on real layout changes
    if (window.innerWidth === lastWidth && Math.abs(window.innerHeight - viewportH) < 160) return;
    lastWidth = window.innerWidth;
    measureLayout();
    updateScroll();
  },
  { passive: true }
);

// Content height changes (fonts loading, images, filters) shift section boundaries
if ('ResizeObserver' in window) {
  new ResizeObserver(() => {
    measureLayout();
    updateScroll();
  }).observe($('#scroll-content'));
}

measureLayout();
updateScroll();
document.fonts?.ready.then(() => {
  measureLayout();
  updateScroll();
});

/* ---------- Active Section Observer ---------- */
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.dataset.section;
      const code = entry.target.dataset.code;
      if (hudChapter) hudChapter.textContent = code;
      railDots.forEach((dot) => dot.classList.toggle('active', dot.dataset.target === id));
      navLinks.forEach((link) => link.classList.toggle('active', link.dataset.nav === id));
    });
  },
  { threshold: 0.05, rootMargin: '-15% 0px -55% 0px' }
);

sections.forEach((s) => sectionObserver.observe(s));

/* ---------- Reveal Animations ---------- */
const revealObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.01, rootMargin: '0px 0px -6% 0px' }
);

$$('.reveal').forEach((el, i) => {
  if (el.closest('#skills-grid') || el.closest('#projects-grid')) {
    el.style.transitionDelay = `${(i % 6) * 35}ms`;
  }
  revealObserver.observe(el);
});

/* ---------- Navigation & Mobile Drawer ---------- */
const menuToggle = $('#menu-toggle');
const mobileDrawer = $('#mobile-drawer');

function closeDrawer() {
  menuToggle.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  mobileDrawer.classList.remove('open');
  mobileDrawer.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('drawer-open');
}

menuToggle?.addEventListener('click', () => {
  const isOpen = mobileDrawer.classList.toggle('open');
  menuToggle.classList.toggle('open', isOpen);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
  document.body.classList.toggle('drawer-open', isOpen);
});

function scrollToSection(id) {
  const target = document.getElementById(id);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$$('[data-nav]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    closeDrawer();
    scrollToSection(el.dataset.nav);
  });
});

railDots.forEach((dot) => {
  dot.addEventListener('click', () => scrollToSection(dot.dataset.target));
});

/* ---------- Skill Domain Filter ---------- */
const filterPills = $$('.filter-pill');
const skillCards = $$('.skill-card');

filterPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const filter = pill.dataset.filter;
    filterPills.forEach((p) => {
      const active = p === pill;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', String(active));
    });
    skillCards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('dimmed', !match);
    });
    if (scene) scene.setSkillFilter(filter);
  });
});

/* ---------- Project Case Study Modal ---------- */
const modal = $('#project-modal');
const modalBody = $('#modal-body');
const modalClose = $('#modal-close');

function openProjectModal(projectId) {
  const project = PROFILE.projects.find((p) => p.id === projectId);
  if (!project) return;

  modalBody.style.setProperty('--modal-accent', project.accent);
  modalBody.innerHTML = `
    <span class="mono-label" style="color:${project.accent}">${project.index} · ${project.year} · ${project.metric}</span>
    <h3 id="modal-title">${project.title}</h3>
    <p class="project-subtitle">${project.subtitle}</p>
    <p class="modal-section-title">Overview</p>
    <p class="modal-text">${project.summary}</p>
    <p class="modal-section-title">System Architecture</p>
    <p class="modal-text">${project.architecture}</p>
    <p class="modal-section-title">Key Outcomes</p>
    <ul class="modal-outcomes">
      ${project.outcomes.map((o) => `<li>${o}</li>`).join('')}
    </ul>
    <p class="modal-section-title">Stack Used</p>
    <div class="project-tags">
      ${project.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
    </div>
  `;

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
}

function closeProjectModal() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
}

$$('.project-card').forEach((card) => {
  card.addEventListener('click', () => openProjectModal(card.dataset.projectId));
});

modalClose?.addEventListener('click', closeProjectModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeProjectModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProjectModal();
    closeDrawer();
  }
  // Quick chapter jumps 1-5 when not typing in inputs
  if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')) {
    const idx = Number(e.key) - 1;
    if (idx >= 0 && idx < sections.length && ['1', '2', '3', '4', '5'].includes(e.key)) {
      scrollToSection(sections[idx].id);
    }
  }
});

/* ---------- Copy Email Button ---------- */
const copyBtn = $('#copy-email-btn');
const copyBadge = $('#copy-badge');
copyBtn?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(PROFILE.email);
    copyBadge.textContent = 'Copied!';
    showToast(`Copied ${PROFILE.email} to clipboard`);
    setTimeout(() => (copyBadge.textContent = 'Copy'), 2200);
  } catch {
    showToast(PROFILE.email);
  }
});

/* ---------- Contact Form ---------- */
const contactForm = $('#contact-form');
const formStatus = $('#form-status');

contactForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = new FormData(contactForm);
  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const message = String(data.get('message') || '').trim();

  if (!name || !email || !message) {
    formStatus.style.color = '#ff7a9e';
    formStatus.textContent = 'Please complete your name, email, and message.';
    return;
  }

  formStatus.style.color = '#00e5ff';
  formStatus.textContent = `Thanks, ${name}! Your message has been queued — I’ll reply within 24 hours.`;
  showToast('Message sent successfully ✓');
  contactForm.reset();
});

/* ---------- Ambient Pointer Halo (Desktop) ---------- */
const cursorGlow = $('#cursor-glow');
if (cursorGlow && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  window.addEventListener(
    'pointermove',
    (e) => {
      cursorGlow.style.opacity = '1';
      cursorGlow.style.left = `${e.clientX}px`;
      cursorGlow.style.top = `${e.clientY}px`;
    },
    { passive: true }
  );
  document.addEventListener('pointerleave', () => {
    cursorGlow.style.opacity = '0';
  });
}
