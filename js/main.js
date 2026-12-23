/* ============================================================
   main.js — Martin Pintar Autorwebsite
   ============================================================ */


// --- Scroll-Lock (Nav + Modal teilen body.overflow; Zähler verhindert Konflikte) ---
let bodyScrollLocks = 0;
function lockBodyScroll() {
  bodyScrollLocks += 1;
  document.body.style.overflow = 'hidden';
}
function unlockBodyScroll() {
  bodyScrollLocks = Math.max(0, bodyScrollLocks - 1);
  if (bodyScrollLocks === 0) document.body.style.overflow = '';
}

// --- Ursprung für Öffnen-Animationen: Mitte des Auslösers, gemessen ab der Ecke des
// geöffneten Elements (offsetLeft/-Top ignorieren dessen laufende Skalierung). Das CSS
// liest --origin-x/--origin-y; der Punkt bleibt im sichtbaren Bereich.
function setOrigin(el, trigger) {
  const r = trigger.getBoundingClientRect();
  const x = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth);
  const y = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight);
  el.style.setProperty('--origin-x', `${x - el.offsetLeft}px`);
  el.style.setProperty('--origin-y', `${y - el.offsetTop}px`);
}

// --- Navigation: transparent → dark on scroll ---
const nav = document.querySelector('.nav');

if (nav) {
  if (!nav.classList.contains('nav--always-dark')) {
    const updateNav = () => {
      nav.classList.toggle('scrolled', window.scrollY > 70);
    };
    window.addEventListener('scroll', updateNav, { passive: true });
    updateNav();
  }
}

// --- Mobile nav toggle ---
const navToggle = document.querySelector('.nav__toggle');
const navLinks  = document.querySelector('.nav__links');

if (navToggle && navLinks) {
  // Zustand für Screenreader; das CSS macht aus aria-expanded="true" das Schließen-Kreuz
  const setToggleState = isOpen => {
    navToggle.setAttribute('aria-expanded', isOpen);
    navToggle.setAttribute('aria-label', isOpen ? 'Menü schließen' : 'Menü öffnen');
  };

  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    if (isOpen) {
      setOrigin(navLinks, navToggle);
      lockBodyScroll();
    } else {
      unlockBodyScroll();
      navToggle.focus(); // Safari fokussiert Knöpfe beim Antippen nicht selbst
    }
    setToggleState(isOpen);
  });

  navLinks.querySelectorAll('.nav__link').forEach(link => {
    link.addEventListener('click', () => {
      if (navLinks.classList.contains('open')) {
        navLinks.classList.remove('open');
        unlockBodyScroll();
      }
      setToggleState(false);
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      navLinks.classList.remove('open');
      unlockBodyScroll();
      setToggleState(false);
      navToggle.focus();
    }
  });

  // Gerät bei offenem Menü gedreht: Über 768 px gibt es kein Menü-Symbol mehr.
  // Menü schließen und Scroll-Sperre lösen; die Fokus-Falle unten greift nur bei
  // gesetzter Klasse 'open' und ist damit ebenfalls beendet. Fokus bleibt unberührt.
  window.matchMedia('(max-width: 768px)').addEventListener('change', e => {
    if (!e.matches && navLinks.classList.contains('open')) {
      navLinks.classList.remove('open');
      unlockBodyScroll();
      setToggleState(false);
    }
  });

  // Fokus-Falle: Tab bleibt im geöffneten Vollbild-Menü (analog zum Leseprobe-Modal)
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !navLinks.classList.contains('open')) return;
    const focusables = Array.from(nav.querySelectorAll('a[href], button:not([disabled])'))
      .filter(el => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last  = focusables[focusables.length - 1];
    if (!nav.contains(document.activeElement)) {
      e.preventDefault(); first.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  });
}

// --- Active nav link (Pretty URLs: /kontakt/ etc.) ---
function pageKeyFromPath(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0 || (parts.length === 1 && parts[0] === 'index.html')) {
    return 'home';
  }
  if (parts[parts.length - 1] === 'index.html') parts.pop();
  return parts[0] || 'home';
}
function pageKeyFromHref(href) {
  if (!href || href === '/' || href === '/index.html') return 'home';
  const clean = href.replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '');
  return clean.split('#')[0].split('/')[0] || 'home';
}
const currentPageKey = pageKeyFromPath(location.pathname);
document.querySelectorAll('.nav__link').forEach(link => {
  const href = link.getAttribute('href');
  const key = pageKeyFromHref(href);
  if (key === currentPageKey) {
    link.classList.add('active');
    link.setAttribute('aria-current', 'page');
  } else {
    link.classList.remove('active');
    link.removeAttribute('aria-current');
  }
});

// --- Intersection Observer: fade-in on scroll ---
// Wo der Browser scroll-gesteuerte Animationen kann, übernimmt CSS (.scroll-reveal)
// für alles, was beim Laden noch unter dem Fenster liegt. Hohe Blöcke bleiben beim
// Übergang, sonst wären sie beim Lesen lange halb durchsichtig.
const supportsScrollReveal = window.CSS && CSS.supports('animation-timeline: view()') &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealChecked = new WeakSet();

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!revealChecked.has(entry.target)) {
      revealChecked.add(entry.target);
      if (supportsScrollReveal && !entry.isIntersecting &&
          entry.boundingClientRect.height < window.innerHeight * 0.6) {
        entry.target.classList.add('scroll-reveal');
        observer.unobserve(entry.target);
        return;
      }
    }
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.fade-in, .book-teaser').forEach(el => {
  observer.observe(el);
});

// --- Startseite: Wind-Zitat entsteht beim Scrollen Wort für Wort (Animation: CSS) ---
// Nur wenn der ganze Zitatblock ins Fenster passt; sonst bleibt die normale Einblendung.
(function () {
  const section = document.querySelector('.quote-section');
  const quote = section && section.querySelector('blockquote');
  if (!quote || !supportsScrollReveal || section.offsetHeight > window.innerHeight * 0.85) return;

  // Screenreader bekommen den Satz am Stück, die Wörter sind nur Optik
  const spoken = document.createElement('span');
  spoken.className = 'visually-hidden';
  spoken.textContent = quote.textContent.replace(/\s+/g, ' ').trim();
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');

  let n = 0;
  Array.from(quote.childNodes).forEach(node => {
    if (node.nodeType !== Node.TEXT_NODE) { visual.append(node); return; } // <br>
    node.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { visual.append(' '); return; }
      const word = document.createElement('span');
      word.className = 'quote-word';
      word.style.setProperty('--i', n++);
      word.textContent = part;
      visual.append(word);
    });
  });
  quote.replaceChildren(spoken, visual);
  quote.style.setProperty('--n', n);

  // Zitat selbst und alles danach laufen auf der Zeitleiste des Zitatblocks
  let after = false, d = 0;
  section.querySelectorAll(':scope > *').forEach(el => {
    if (el === quote) { after = true; }
    else if (!after) return;
    observer.unobserve(el);
    el.classList.remove('fade-in', 'scroll-reveal', 'visible');
    if (el !== quote) {
      el.classList.add('zitat-nach');
      el.style.setProperty('--d', d++);
    }
  });
  section.classList.add('is-writing');
})();

// Hinweis: Kein JS-Smooth-Scroll für Anker-Links — html { scroll-behavior: smooth }
// + der prefers-reduced-motion-Block in style.css regeln das vollständig. Ein früherer
// JS-Handler hat per preventDefault() den Fokus-Sprung des Skip-Links unterbunden.

// --- GoatCounter Event Tracking ---
function gcEvent(path, title) {
  if (typeof window.goatcounter === 'undefined' || !window.goatcounter.count) return;
  window.goatcounter.count({ path: 'event/' + path, title: title, event: true });
}

// Amazon-Kaufbuttons
document.querySelectorAll('.book-entry__links a').forEach(link => {
  link.addEventListener('click', function () {
    const book   = this.closest('article')?.querySelector('.book-entry__title')?.textContent.trim() || 'unbekannt';
    const format = this.textContent.trim();
    gcEvent('amazon-kauf/' + book + '/' + format, 'Amazon: ' + format + ' — ' + book);
  });
});

// Aktion 12/2026: eBook-Knopf in den Buchkarten der Startseite
document.querySelectorAll('.book-teaser__actions a[href*="amazon.de/dp/"]').forEach(link => {
  link.addEventListener('click', function () {
    const book   = this.closest('article')?.querySelector('.book-teaser__title')?.textContent.trim() || 'unbekannt';
    const format = this.textContent.trim();
    gcEvent('amazon-kauf/' + book + '/' + format, 'Amazon: ' + format + ' — ' + book);
  });
});

// Rezensions-Links
document.querySelectorAll('.book-entry__review-link').forEach(link => {
  link.addEventListener('click', function () {
    const book = this.closest('article')?.querySelector('.book-entry__title')?.textContent.trim() || 'unbekannt';
    gcEvent('rezension/' + book, 'Rezension: ' + book);
  });
});

// Amazon-Kaufbuttons in den Leseprobe-Modals (alle Footer-Buttons, Format im Label).
document.querySelectorAll('.modal-dialog').forEach(modal => {
  modal.querySelectorAll('.modal__footer a.btn').forEach(link => {
    link.addEventListener('click', () => {
      const book = modal.querySelector('.modal__title')?.textContent.trim() || 'unbekannt';
      const format = link.textContent.trim() || 'Leseprobe-Modal';
      gcEvent('amazon-kauf/' + book + '/' + format, 'Amazon: ' + format + ' — ' + book);
    });
  });
});

// Amazon-Autorenseite: CTA am Seitenende + Footer-Icon. Eigene Kategorie
// "autorenseite" (ohne amazon-Präfix), damit die Kauf-KPIs unverfälscht bleiben.
const pageSlug = currentPageKey === 'home' ? 'index' : currentPageKey;
document.querySelectorAll('.amazon-cta a.btn').forEach(link => {
  if (link.closest('.amazon-cta__pair')) return; // Goodreads/LovelyBooks zählen eigen
  link.addEventListener('click', () => {
    gcEvent('autorenseite/cta-' + pageSlug, 'Amazon-Autorenseite: CTA ' + pageSlug);
  });
});
document.querySelectorAll('.footer__amazon-link').forEach(link => {
  link.addEventListener('click', () => {
    gcEvent('autorenseite/footer-' + pageSlug, 'Amazon-Autorenseite: Footer ' + pageSlug);
  });
});

// Über mich: Goodreads und LovelyBooks unter dem Amazon-Button.
document.querySelectorAll('.amazon-cta__pair a').forEach(link => {
  link.addEventListener('click', () => {
    const ziel = link.href.includes('goodreads') ? 'goodreads' : 'lovelybooks';
    gcEvent('autorenseite/' + ziel + '-' + pageSlug, ziel + '-Profil: Textlink ' + pageSlug);
  });
});

// Über mich: Eintrag der Stadt Klagenfurt am Ende der Biografie, gleiches Muster.
document.querySelectorAll('.about-bio__link').forEach(link => {
  link.addEventListener('click', () => {
    gcEvent('autorenseite/klagenfurt-eintrag-' + pageSlug, 'Stadt Klagenfurt: Künstlereintrag ' + pageSlug);
  });
});

// Goodreads-Autorenprofil im Footer: eigene Kategorie, gleiches Muster wie Amazon.
document.querySelectorAll('.footer__goodreads-link').forEach(link => {
  link.addEventListener('click', () => {
    gcEvent('autorenseite/goodreads-footer-' + pageSlug, 'Goodreads-Profil: Footer ' + pageSlug);
  });
});

// LovelyBooks-Autorenprofil im Footer: gleiches Muster wie Goodreads.
document.querySelectorAll('.footer__lovelybooks-link').forEach(link => {
  link.addEventListener('click', () => {
    gcEvent('autorenseite/lovelybooks-footer-' + pageSlug, 'LovelyBooks-Profil: Footer ' + pageSlug);
  });
});

// Kontaktformular absenden
const contactForm = document.querySelector('.form');
if (contactForm) {
  contactForm.addEventListener('submit', function () {
    // Honeypot-Feld ("_gotcha") ist fuer Menschen unsichtbar — nur Bots fuellen es aus.
    // Formspree verwirft die Nachricht dann serverseitig, wir tracken es nur separat.
    const honeypot = this.querySelector('[name="_gotcha"]');
    if (honeypot && honeypot.value) {
      gcEvent('kontakt/bot-abgewehrt', 'Bot abgewehrt (Honeypot)');
    } else {
      gcEvent('kontakt/formular-absenden', 'Kontaktformular abgesendet');
    }
  });
}

// --- Leseprobe Modal (<dialog>) ---
// showModal() sperrt die Seite dahinter, hält den Tabulator im Dialog, schließt mit
// Escape und gibt den Fokus danach zurück; Ein-/Ausblenden und Scroll-Sperre macht das CSS.
const allModals = document.querySelectorAll('.modal-dialog');

// Atmosphären-Video im Modal-Kopf (reduced-motion: Hero ist per CSS ausgeblendet)
function startModalHero(modal) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = modal.querySelector('.modal__hero');
  if (!hero) return;
  const video = hero.querySelector('video');
  if (!video) return;
  if (!video.getAttribute('src')) {
    video.src = hero.dataset.heroVideo;
    video.load();
  }
  const playAttempt = video.play();
  if (playAttempt && typeof playAttempt.catch === 'function') {
    playAttempt.catch(() => { /* Autoplay blockiert → Standbild */ });
  }
}

function stopModalHero(modal) {
  const video = modal.querySelector('.modal__hero video');
  if (video) video.pause();
}

function openModal(id, trigger) {
  const modal = document.getElementById('modal-' + id);
  if (!modal || modal.open) return;
  modal.showModal();
  const sheet = modal.querySelector('.modal');
  if (sheet) setOrigin(sheet, trigger); // Fenster wächst aus dem angeklickten Cover
  startModalHero(modal);
  // Fokus auf die Seite selbst, nicht auf "Schliessen" — Screenreader lesen dadurch
  // zuerst Label und Buchtitel, Pfeiltasten scrollen sofort den Text.
  const page = modal.querySelector('.modal__page');
  if (page) page.focus({ preventScroll: true });
}

allModals.forEach(modal => {
  // Klick neben die Seite schließt — nur wenn er auch dort begann (nicht beim
  // Markieren von Text, das außerhalb endet)
  let downOutside = false;
  modal.addEventListener('pointerdown', e => { downOutside = e.target === modal; });
  modal.addEventListener('click', e => { if (e.target === modal && downOutside) modal.close(); });
  const btn = modal.querySelector('.modal__close');
  if (btn) btn.addEventListener('click', () => modal.close());
  // close kommt bei jedem Weg (Button, Escape, Klick daneben)
  modal.addEventListener('close', () => stopModalHero(modal));
});

document.querySelectorAll('[data-modal]').forEach(trigger => {
  const activate = () => {
    const id = trigger.dataset.modal;
    openModal(id, trigger);
    gcEvent('leseprobe/' + id, 'Leseprobe: ' + id);
    // Knopf im Schlussbild des Lieds zusätzlich einzeln zählen (sonst nicht vom Cover zu unterscheiden)
    if (trigger.closest('.lied__schluss')) {
      gcEvent('audio/der-wind-erinnert-sich-schluss-leseprobe', 'Lied-Schluss: Leseprobe geöffnet');
    }
  };
  trigger.addEventListener('click', activate);
  // role="button"-Divs feuern bei Enter/Leertaste kein click-Event
  trigger.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      activate();
    }
  });
});

// --- Dark Mode Toggle ---
const themeToggle = document.getElementById('theme-toggle');

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  // Gesperrter Speicher (strenge Datenschutz-Einstellung) darf das Umschalten nicht stoppen
  try { localStorage.setItem('mp-theme', theme); } catch (e) { /* Wahl gilt nur für diese Seite */ }
  if (themeToggle) {
    themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Heller Modus' : 'Dunkler Modus');
  }
}

if (themeToggle) {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  themeToggle.setAttribute('aria-label', current === 'dark' ? 'Heller Modus' : 'Dunkler Modus');

  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    switchTheme(isDark ? 'light' : 'dark');
  });
}

// Knopf staucht sich kurz und federt zurück (nur ohne reduzierte Bewegung aufgerufen)
function squashToggle() {
  themeToggle.animate(
    [
      { scale: '1 1' },
      { scale: '1.16 0.78', offset: 0.35 },
      { scale: '0.94 1.08', offset: 0.7 },
      { scale: '1 1' }
    ],
    { duration: 280, easing: 'ease-out' }
  );
}

// Neues Farbschema öffnet sich als Kreis vom Knopf aus (View Transition);
// ohne Unterstützung oder bei reduzierter Bewegung: sofortiger Wechsel wie bisher
function switchTheme(theme) {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    applyTheme(theme);
    if (!reduced) squashToggle();
    return;
  }
  const r = themeToggle.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  root.classList.add('theme-vt');
  const transition = document.startViewTransition(() => applyTheme(theme));
  transition.ready.then(() => {
    squashToggle(); // erst hier: vorher steht das Bild für die Aufnahme still
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', pseudoElement: '::view-transition-new(root)' }
    );
  }).catch(() => { /* Übergang übersprungen: Theme ist trotzdem gesetzt */ });
  transition.finished.finally(() => root.classList.remove('theme-vt'));
}

// OS-Präferenz live mitlesen (nur ohne manuelle Speicherung)
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  let gespeichert = null;
  try { gespeichert = localStorage.getItem('mp-theme'); } catch (err) { /* zählt wie nichts gespeichert */ }
  if (!gespeichert) {
    document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
  }
});

// --- Web Share API ---
document.querySelectorAll('.share-btn').forEach(btn => {
  const url   = btn.dataset.shareUrl;
  const title = btn.dataset.shareTitle;
  const text  = btn.dataset.shareText;

  btn.addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        gcEvent('share/' + title, 'Geteilt: ' + title);
      } catch (e) {
        // Abgebrochen vom Nutzer — kein Fehler
      }
    } else {
      // Fallback: Dropdown mit "Link kopieren"
      const fallbackId = 'share-fallback-' + btn.closest('article')?.id;
      const fallback   = document.getElementById(fallbackId);
      if (fallback) {
        const isHidden = fallback.hidden;
        document.querySelectorAll('.share-fallback').forEach(f => { f.hidden = true; });
        fallback.hidden = !isHidden;
      }
    }
  });
});

document.querySelectorAll('.share-copy-btn').forEach(btn => {
  btn.addEventListener('click', async () => {
    const url     = btn.dataset.url;
    const copied  = btn.nextElementSibling;
    try {
      await navigator.clipboard.writeText(url);
      const book = btn.closest('article')?.querySelector('.book-entry__title')?.textContent.trim() || 'unbekannt';
      gcEvent('share/' + book, 'Geteilt (Link kopiert): ' + book);
      if (copied) {
        copied.hidden = false;
        setTimeout(() => { copied.hidden = true; }, 2000);
      }
    } catch (e) {
      // Clipboard nicht verfügbar — stumm scheitern
    }
  });
});

// Fallback schließen bei Klick außerhalb
document.addEventListener('click', e => {
  if (!e.target.closest('.book-entry__share')) {
    document.querySelectorAll('.share-fallback').forEach(f => { f.hidden = true; });
  }
});

// ============================================================
// SCROLL PROGRESS BAR
// ============================================================
(function () {
  const bar = document.createElement('div');
  bar.id = 'scroll-progress';
  // In die fixierte Nav hängen (Unterkante), nicht an den oberen Bildschirmrand
  (document.querySelector('.nav') || document.body).appendChild(bar);

  // Mit Scroll-Zeitleiste wächst der Balken rein per CSS; das hier ist der Rückfall
  if (window.CSS && CSS.supports('animation-timeline: scroll()')) return;

  function update() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY / max, 1) : 0) + ')';
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
})();

// ============================================================
// FALLING LEAVES (nur Hero-Sektion / Startseite)
// ============================================================
(function () {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Zwei selbst gezeichnete Blätter (VectorCraft), hier als vereinfachte Klein-Fassung:
  // nur Silhouette und Stiel, ohne Adern und Lichtreflex, mit leuchtenden Verläufen
  // (Ahorn Orange nach Rot, Eiche Gold nach Orange), damit sie auf dem dunklen Hero
  // schon bei 20 bis 38 px klar lesbar sind. Die detaillierten Fassungen liegen in
  // projects/video-intro/. Verläufe pro Blatt inline mit Zähler `n` in den IDs,
  // damit mehrere Kopien einander nicht in die Quere kommen.
  const BLATT_FORMEN = [
    n =>
      '<svg viewBox="0 0 600 600" width="1em" height="1em" xmlns="http://www.w3.org/2000/svg">' +
      '<radialGradient id="hl-a' + n + '" cx="300" cy="330" r="270" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#F28C2E"/><stop offset="1" stop-color="#C42A1C"/></radialGradient>' +
      '<path d="M300 404 C302 460 314 510 340 552" fill="none" stroke="#C42A1C" stroke-width="20" stroke-linecap="round"/>' +
      '<polygon points="300,52 318,104 336,96 342,150 370,136 356,232 412,214 430,172 452,186 508,118 498,184 546,186 482,258 506,274 424,322 478,342 530,350 478,380 488,402 404,398 342,410 314,402 300,412 258,410 196,398 112,402 122,380 70,350 122,342 176,322 94,274 118,258 54,186 102,184 92,118 148,186 170,172 188,214 244,232 230,136 258,150 264,96 282,104" fill="url(#hl-a' + n + ')"/></svg>',
    n =>
      '<svg viewBox="0 0 600 600" width="1em" height="1em" xmlns="http://www.w3.org/2000/svg">' +
      '<linearGradient id="hl-a' + n + '" x1="300" y1="512" x2="300" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#D9822B"/><stop offset="1" stop-color="#F0C45A"/></linearGradient>' +
      '<path d="M300 500 C300 528 296 552 284 574" fill="none" stroke="#D9822B" stroke-width="20" stroke-linecap="round"/>' +
      '<path d="M364 290 C364 413 335 512 300 512 C265 512 236 413 236 290 C236 167 265 68 300 68 C335 68 364 167 364 290 Z M384 236 C384 301 346 354 300 354 C254 354 216 301 216 236 C216 171 254 118 300 118 C346 118 384 171 384 236 Z M373 452 C380 462 373 477 359 486 C345 495 329 494 323 484 C316 474 323 459 337 450 C351 441 367 442 373 452 Z M422 380 C430 396 417 419 393 432 C369 445 342 443 334 428 C326 412 339 389 363 376 C387 363 414 365 422 380 Z M456 304 C464 323 445 349 414 361 C384 374 352 368 344 348 C336 329 355 303 386 291 C416 278 448 284 456 304 Z M462 228 C468 248 447 272 415 282 C383 291 352 281 346 260 C340 240 361 216 393 206 C425 197 456 207 462 228 Z M437 156 C441 174 422 194 395 199 C368 205 343 195 339 176 C335 158 354 138 381 133 C408 127 433 137 437 156 Z M390 99 C392 115 377 131 356 134 C335 137 317 126 314 109 C312 93 327 77 348 74 C369 71 387 82 390 99 Z M277 494 C271 503 257 504 244 496 C231 488 226 475 231 466 C237 457 251 456 264 464 C277 472 282 485 277 494 Z M266 446 C258 462 233 464 209 451 C186 439 174 417 182 402 C190 386 215 384 239 397 C262 409 274 431 266 446 Z M256 370 C248 390 216 396 186 383 C155 371 136 345 144 326 C152 306 184 300 214 313 C245 325 264 351 256 370 Z M253 281 C246 302 215 312 183 302 C151 293 129 268 135 247 C142 226 173 216 205 226 C237 235 259 260 253 281 Z M261 197 C257 215 231 225 203 219 C175 213 155 194 159 175 C163 157 189 147 217 153 C245 159 265 178 261 197 Z M284 127 C281 143 263 154 242 151 C221 148 206 133 208 117 C211 101 229 90 250 93 C271 96 286 111 284 127 Z M334 82 C334 104 319 122 300 122 C281 122 266 104 266 82 C266 60 281 42 300 42 C319 42 334 60 334 82 Z" fill="url(#hl-a' + n + ')"/></svg>'
  ];

  // Blattgröße in rem (20 bis 32 px), die Blätter fallen mit der normalen Dauer.
  const GROESSE_MIN = 1.25;
  const GROESSE_SPANNE = 0.75;
  const staub = new Set([3, 6]); // 6 Blätter + 2 Staub-Punkte = 8 Spans
  let blattNr = 0;
  for (let i = 0; i < 8; i++) {
    const leaf = document.createElement('span');
    leaf.className = 'hero__leaf';
    leaf.setAttribute('aria-hidden', 'true');
    if (staub.has(i)) {
      leaf.textContent = '·';
    } else {
      // abwechselnd Ahorn und Eiche, jedes zweite Blatt gespiegelt
      leaf.classList.add('hero__leaf--blatt'); // kräftigere Deckkraft als der Staub
      leaf.innerHTML = BLATT_FORMEN[blattNr % 2](blattNr);
      if (Math.floor(blattNr++ / 2) % 2) leaf.classList.add('hero__leaf--flip');
    }
    leaf.style.setProperty('--leaf-left',     (4  + Math.random() * 92) + '%');
    leaf.style.setProperty('--leaf-delay',    (Math.random() * 14)      + 's');
    const blatt = leaf.classList.contains('hero__leaf--blatt');
    leaf.style.setProperty('--leaf-duration', (7 + Math.random() * 9) + 's');
    leaf.style.setProperty('--leaf-size',     blatt ? (GROESSE_MIN + Math.random() * GROESSE_SPANNE) + 'rem'
                                                    : (0.5 + Math.random() * 0.7) + 'rem');
    hero.appendChild(leaf);
  }
})();

// ============================================================
// REVIEW SLIDER — Dots, Autoplay 10 s, Swipe (Mobile)
// ============================================================
document.querySelectorAll('.review-slider').forEach(slider => {
  const slides = slider.querySelectorAll('.review-slider__slide');
  const dots   = slider.querySelectorAll('.review-slider__dot');
  if (!slides.length) return;

  let idx = 0;
  let timer = null;
  const INTERVAL_MS = 10000;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function goTo(next) {
    idx = ((next % slides.length) + slides.length) % slides.length;
    slides.forEach((s, i) => {
      const on = i === idx;
      s.classList.toggle('active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    dots.forEach((d, i) => {
      d.classList.toggle('active', i === idx);
      d.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
    });
  }

  function stopAuto() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startAuto() {
    if (reduceMotion || slides.length < 2) return;
    stopAuto();
    timer = setInterval(() => goTo(idx + 1), INTERVAL_MS);
  }

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      goTo(i);
      startAuto();
    });
  });

  // Pause bei Hover/Fokus (Desktop), nach Verlassen weiter
  slider.addEventListener('mouseenter', stopAuto);
  slider.addEventListener('mouseleave', startAuto);
  slider.addEventListener('focusin', stopAuto);
  slider.addEventListener('focusout', e => {
    if (!slider.contains(e.relatedTarget)) startAuto();
  });

  // Swipe (Touch): horizontal > 40 px wechselt die Rezension
  let touchX = null;
  slider.addEventListener('touchstart', e => {
    touchX = e.changedTouches[0].screenX;
    stopAuto();
  }, { passive: true });
  slider.addEventListener('touchend', e => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].screenX - touchX;
    touchX = null;
    if (Math.abs(dx) > 40) goTo(idx + (dx < 0 ? 1 : -1));
    startAuto();
  }, { passive: true });

  startAuto();
});

// ============================================================
// COVER-VIDEOS: 3s Titel-Cover, dann Video endlos (Loop);
// Titel bleibt via .book-cover-title-Overlay durchgehend stehen.
// Viewport-Start; reduced-motion = nur Standbild; Tilt bleibt
// ============================================================
(function initCoverVideos() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const COVER_MS = 3000;
  const wraps = document.querySelectorAll('[data-cover-video]');
  if (!wraps.length) return;

  function ensureSrc(wrap, video) {
    const src = wrap.getAttribute('data-cover-video');
    if (src && !video.getAttribute('src')) {
      video.src = src;
      video.load();
    }
  }

  // Poster erst jetzt und aus dem schon geladenen Cover (gleiche Datei, kein zweiter Download);
  // ein poster-Attribut im HTML würde das Cover beim Seitenaufruf zusätzlich als JPG laden
  function ensurePoster(wrap, video) {
    if (video.getAttribute('poster')) return;
    const img = wrap.querySelector('picture img');
    if (!img) return;
    const set = () => { if (img.currentSrc) video.poster = img.currentSrc; };
    if (img.complete) set();
    else img.addEventListener('load', set, { once: true });
  }

  function showCover(media, video) {
    media.classList.remove('is-playing');
    video.pause();
  }

  function showVideo(media, video) {
    try { video.currentTime = 0; } catch (_) { /* ignore */ }
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.then === 'function') {
      playAttempt
        .then(() => { media.classList.add('is-playing'); })
        .catch(() => { /* Autoplay blockiert → Cover bleibt */ });
    } else {
      media.classList.add('is-playing');
    }
  }

  function startCycle(wrap) {
    if (wrap._coverCycleId) return;
    const video = wrap.querySelector('video.book-cover-video');
    const media = wrap.querySelector('.book-cover-media');
    if (!video || !media) return;

    ensurePoster(wrap, video);
    ensureSrc(wrap, video);
    showCover(media, video);
    wrap._coverCycleId = setTimeout(() => {
      showVideo(media, video);
    }, COVER_MS);
  }

  function stopCycle(wrap) {
    if (wrap._coverCycleId) {
      clearTimeout(wrap._coverCycleId);
      wrap._coverCycleId = null;
    }
    const video = wrap.querySelector('video.book-cover-video');
    const media = wrap.querySelector('.book-cover-media');
    if (video) video.pause();
    if (media) media.classList.remove('is-playing');
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) startCycle(entry.target);
      else stopCycle(entry.target);
    });
  }, { rootMargin: '80px 0px', threshold: 0.2 });

  wraps.forEach(wrap => io.observe(wrap));
})();

// ============================================================
// LIED ZUM BUCH, Anfang (Bücher-Seite; eingesetzt von scripts/autor-website/lied-wind.py, dort ändern)
// Zeile, Linie und Schluss werden immer aus der Stelle im Lied berechnet, nie aus eigenen Zeitgebern:
// Nach Sperrbildschirm oder Tabwechsel stimmt die Anzeige deshalb sofort wieder.
// ============================================================
(function initLied() {
  const lied = document.querySelector('.lied');
  if (!lied) return;

  const q       = s => lied.querySelector(s);
  const audio   = q('.lied__audio');
  const buehne  = q('.lied__buehne');
  const fenster = q('.lied__fenster');
  const rolle   = q('.lied__rolle');
  const knopf   = q('.lied__knopf');
  const linie   = q('.lied__linie');
  const regler  = q('.lied__regler');
  const nochmal = q('.lied__nochmal');
  const meldung = q('.lied__meldung');
  const media   = q('[data-lied-video]');
  const video   = media.querySelector('video');
  const wenigerBewegung = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SLUG = 'der-wind-erinnert-sich';

  let dauer    = Number(lied.dataset.dauer);
  let zug      = null;  // Stelle, während die Linie gezogen wird
  let wunsch   = null;  // Stelle, die erst nach dem Laden angesprungen werden kann
  let dran     = -2;    // zuletzt gezeigte Zeile (-1 = noch vor der ersten)
  let leuchtet = null;
  let kapitel  = null;  // Kapiteltitel, der gerade beim Text steht
  let bild     = 0;     // laufender requestAnimationFrame
  let ladeUhr  = 0;
  let imBild   = true;
  let gezaehltStart = false, gezaehltDurch = false;

  // Gesungene Zeilen aus dem ganzen Text ins Fenster übernehmen. Zeilen ohne Zeit stehen nur im ganzen Text.
  const zahl = wert => (wert && Number.isFinite(Number(wert)) ? Number(wert) : null);
  const vorlage = Array.from(lied.querySelectorAll('.lied__strophen .lied__zeile')).filter(el => zahl(el.dataset.start) !== null);
  const zeilen = vorlage.map((el, i) => {
    const kopie = el.cloneNode(true);
    if (i && el.closest('.lied__strophe') !== vorlage[i - 1].closest('.lied__strophe')) kopie.classList.add('lied__zeile--strophe');
    rolle.append(kopie);
    const paar = el.closest('.lied__paar');
    return { el: kopie, start: zahl(el.dataset.start), ende: zahl(el.dataset.ende), quelle: paar && paar.querySelector('.lied__quelle') };
  });
  const letzte = zeilen[zeilen.length - 1];
  if (letzte && letzte.ende !== null) letzte.ende += 1.2; // das letzte Wort und sein Kapiteltitel dürfen nachklingen
  const schlussAb = letzte?.ende ?? Infinity;

  audio.removeAttribute('controls');
  buehne.hidden = false;

  // Nach einem Sprung in der MP3 (variable Bitrate) kann die Uhr des Browsers leicht über das Ende laufen
  const stelle = () => Math.min(zug ?? wunsch ?? audio.currentTime, dauer);
  const laeuft = () => !audio.paused && !audio.ended && !audio.error;
  const uhr = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  // --- Anzeige ---
  function rolleSetzen(sofort) {
    const z = zeilen[Math.max(dran, 0)];
    if (!z) return;
    const ende = Math.max(0, rolle.offsetHeight - fenster.clientHeight);
    const y = Math.min(ende, Math.max(0, z.el.offsetTop + z.el.offsetHeight / 2 - fenster.clientHeight / 2));
    rolle.classList.toggle('springt', sofort);
    rolle.style.setProperty('--rolle', `${-Math.round(y)}px`);
    fenster.classList.toggle('ist-gerollt', y > 0);
  }

  function zeileZeigen(t) {
    let i = -1;
    zeilen.forEach((z, n) => { if (z.start <= t + 0.15) i = n; });
    const singt = i >= 0 && (zeilen[i].ende === null || t < zeilen[i].ende); // im Zwischenspiel leuchtet nichts
    const neu = singt ? zeilen[i].el : null;
    if (neu !== leuchtet) {
      if (leuchtet) leuchtet.classList.remove('ist-dran');
      if (neu) neu.classList.add('ist-dran');
      leuchtet = neu;
      fenster.classList.toggle('ist-pause', !neu);
    }
    kapitelZeigen(singt ? zeilen[i].quelle : null);
    if (i !== dran) {
      const sprung = Math.abs(i - dran) > 2;
      dran = i;
      rolleSetzen(sprung);
    }
  }

  // Kapiteltitel: zwei Plätze übereinander, der alte geht, dann kommt der neue. Im Refrain steht keiner.
  function kapitelZeigen(quelle) {
    if (quelle === kapitel) return;
    kapitel = quelle;
    const alt = q('.lied__kapitel > .ist-da');
    const neu = q('.lied__kapitel > span:not(.ist-da)');
    if (alt) alt.classList.remove('ist-da');
    if (!quelle) return;
    neu.replaceChildren(...quelle.cloneNode(true).childNodes);
    neu.classList.add('ist-da');
  }

  function reglerSetzen(t) {
    regler.value = Math.round(t);
    regler.setAttribute('aria-valuetext', `${Math.floor(t / 60)} Minuten ${Math.floor(t % 60)} Sekunden`);
  }

  let anteilAlt = '', zeitAlt = '';
  function zeichnen() {
    const t = stelle();
    const anteil = (t / dauer * 100).toFixed(1) + '%';
    if (anteil !== anteilAlt) linie.style.setProperty('--anteil', anteilAlt = anteil);
    const zeit = uhr(t);
    if (zeit !== zeitAlt) {
      q('.lied__zeit-jetzt').textContent = zeitAlt = zeit;
      // Liegt der Fokus auf der Linie, würde ein Screenreader sonst jede Sekunde vorlesen
      if (document.activeElement !== regler) reglerSetzen(t);
    }
    zeileZeigen(t);

    const still = zug === null && (audio.ended || (audio.paused && t >= dauer - 0.05));
    lied.classList.toggle('is-schluss', still || t >= schlussAb);
    if (still !== lied.classList.contains('is-still')) {
      const fokus = still && q('.lied__steuerung').contains(document.activeElement);
      lied.classList.toggle('is-still', still);
      if (fokus) nochmal.focus({ preventScroll: true }); // Fokus nicht mit der Bedienung verlieren
    }
    if (!gezaehltDurch && lied.classList.contains('is-schluss') && zug === null && gehoert() >= dauer * 0.9) {
      gezaehltDurch = true;
      gcEvent('audio/' + SLUG + '-durchgehoert', 'Lied durchgehört: Der Wind erinnert sich');
    }
  }

  // Wirklich gehörte Sekunden: Wer nur zum Schluss springt, zählt nicht als durchgehört
  function gehoert() {
    let s = 0;
    for (let i = 0; i < audio.played.length; i++) s += audio.played.end(i) - audio.played.start(i);
    return s;
  }

  function takt() {
    zeichnen();
    bild = laeuft() ? requestAnimationFrame(takt) : 0;
  }

  function zustand() {
    const an = laeuft();
    lied.classList.toggle('is-laufend', an);
    knopf.setAttribute('aria-label', an ? 'Lied anhalten' : 'Lied abspielen');
    if (an && !bild) bild = requestAnimationFrame(takt);
    coverBewegen();
    zeichnen();
  }

  // Cover: Video nur, solange das Lied läuft und das Cover zu sehen ist; bei Pause bleibt das Bild stehen
  function coverBewegen() {
    if (!laeuft() || audio.readyState < 3 || !imBild || wenigerBewegung.matches) {
      video.pause();
      if (audio.ended || wenigerBewegung.matches) media.classList.remove('is-playing');
      return;
    }
    if (!video.getAttribute('src')) video.src = media.dataset.liedVideo;
    if (!video.paused) return;
    const versuch = video.play();
    if (versuch) versuch.then(() => media.classList.add('is-playing')).catch(() => { /* gesperrt: Cover bleibt stehen */ });
  }

  // --- Bedienung ---
  const LADETEXT = 'Das Lied wird geladen …';
  function laden(an) {
    clearTimeout(ladeUhr);
    lied.classList.toggle('is-laedt', an);
    if (an) ladeUhr = setTimeout(() => { meldung.textContent = LADETEXT; }, 2000);
    else if (meldung.textContent === LADETEXT) meldung.textContent = ''; // eine Fehlermeldung bleibt stehen
  }

  function fehler() {
    if (audio.currentTime) wunsch = audio.currentTime; // nach einem Abbruch an derselben Stelle weiter
    audio.pause();
    laden(false);
    zustand();
    meldung.textContent = 'Das Lied lässt sich gerade nicht laden. Ein neuer Versuch ist jederzeit möglich.';
  }

  function abspielen() {
    meldung.textContent = '';
    if (audio.error) audio.load();
    if (audio.ended) springen(0);
    const versuch = audio.play();
    // AbortError: selbst wieder angehalten, bevor der Ton da war
    if (versuch) versuch.catch(e => { if (e.name !== 'AbortError') fehler(); });
  }

  function springen(t) {
    const ziel = Math.min(Math.max(t, 0), dauer);
    if (audio.readyState > 0) audio.currentTime = ziel;
    else wunsch = ziel;
    reglerSetzen(ziel);
    zeichnen();
  }

  knopf.addEventListener('click', () => { if (laeuft()) audio.pause(); else abspielen(); });
  nochmal.addEventListener('click', () => {
    const tastatur = document.activeElement === nochmal;
    springen(0);
    abspielen();
    if (tastatur) knopf.focus({ preventScroll: true });
  });

  // Linie mit Maus und Finger: beim Ziehen zeigen, beim Loslassen springen (eigene Rechnung, weil
  // Safari am iPhone einen Tipp neben den Griff eines Reglers nicht annimmt)
  const zeigerStelle = e => {
    const r = regler.getBoundingClientRect();
    return Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * dauer;
  };
  regler.addEventListener('pointerdown', e => {
    if (e.button) return;
    e.preventDefault();
    regler.focus({ preventScroll: true });
    regler.setPointerCapture(e.pointerId);
    zug = zeigerStelle(e);
    zeichnen();
  });
  regler.addEventListener('pointermove', e => {
    if (zug === null) return;
    zug = zeigerStelle(e);
    zeichnen();
  });
  regler.addEventListener('pointerup', () => {
    if (zug === null) return;
    const ziel = zug;
    zug = null;
    springen(ziel);
  });
  regler.addEventListener('pointercancel', () => { zug = null; zeichnen(); }); // Finger scrollt die Seite
  // Tastatur: Pfeile 5 Sekunden, Pos1/Ende und Bild auf/ab macht der Browser (kommt als input)
  regler.addEventListener('keydown', e => {
    reglerSetzen(stelle());
    const schritt = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
    if (!schritt || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    springen(stelle() + schritt);
  });
  regler.addEventListener('input', () => { if (zug === null) springen(Number(regler.value)); });

  // --- Audio ---
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration)) {
      dauer = audio.duration;
      regler.max = Math.floor(dauer);
      q('.lied__zeit-ganz').textContent = uhr(dauer);
    }
    if (wunsch !== null) { audio.currentTime = wunsch; wunsch = null; }
  });
  audio.addEventListener('play', () => {
    if (audio.readyState < 3) laden(true);
    zustand();
  });
  audio.addEventListener('waiting', () => laden(true));
  audio.addEventListener('playing', () => {
    laden(false);
    zustand();
    sperrbildschirm();
    if (!gezaehltStart) {
      gezaehltStart = true;
      gcEvent('audio/' + SLUG, 'Lied gestartet: Der Wind erinnert sich');
    }
  });
  audio.addEventListener('pause', () => { laden(false); zustand(); });
  audio.addEventListener('ended', zustand);
  audio.addEventListener('error', fehler);
  ['timeupdate', 'seeked'].forEach(name => audio.addEventListener(name, zeichnen));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) zustand(); });

  // Leseprobe geöffnet (egal auf welchem Weg): Das Lied hält an
  const dialoge = new MutationObserver(() => {
    if (document.querySelector('.modal-dialog[open]')) audio.pause();
  });
  document.querySelectorAll('.modal-dialog').forEach(d => dialoge.observe(d, { attributes: true, attributeFilter: ['open'] }));

  // Angaben und Tasten für Sperrbildschirm und Kopfhörer
  function sperrbildschirm() {
    if (!('mediaSession' in navigator) || navigator.mediaSession.metadata) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'Der Wind erinnert sich',
      artist: 'Martin Pintar',
      album: 'Das Lied zum Buch',
      artwork: [
        { src: '/assets/images/wind-cover-420.jpg', sizes: '420x672', type: 'image/jpeg' },
        { src: '/assets/images/wind-cover.jpg', sizes: '800x1280', type: 'image/jpeg' }
      ]
    });
    const tasten = {
      play: abspielen,
      pause: () => audio.pause(),
      seekto: d => springen(d.seekTime),
      seekbackward: d => springen(stelle() - (d.seekOffset || 10)),
      seekforward: d => springen(stelle() + (d.seekOffset || 10))
    };
    Object.keys(tasten).forEach(name => {
      try { navigator.mediaSession.setActionHandler(name, tasten[name]); } catch (e) { /* Taste nicht unterstützt */ }
    });
  }

  new IntersectionObserver(eintraege => {
    imBild = eintraege[eintraege.length - 1].isIntersecting;
    coverBewegen();
  }).observe(media);
  wenigerBewegung.addEventListener('change', coverBewegen);
  if (window.ResizeObserver) {
    const groesse = new ResizeObserver(() => rolleSetzen(true)); // Drehen, Fensterbreite, nachgeladene Schrift
    groesse.observe(fenster);
    groesse.observe(rolle);
  }

  zeichnen();

  // Link von der Startseite (#lied): gleich beim Lied beginnen, statt sichtbar durch beide Bücher zu scrollen.
  // Für die Bücher selbst macht das der pagereveal-Handler im Seitenkopf. Zurück/Vor behält seine alte Stelle.
  if (location.hash === '#lied' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
    const seite = document.documentElement;
    const inhalt = q('.lied__inhalt');
    inhalt.style.transition = 'none'; // sofort da, die Seite blendet schon als Ganzes ein
    inhalt.classList.add('visible');
    seite.style.scrollBehavior = 'auto';
    lied.scrollIntoView();
    window.addEventListener('load', () => requestAnimationFrame(() => {
      seite.style.scrollBehavior = '';
      inhalt.style.transition = '';
    }), { once: true });
  }
})();
// Lied zum Buch, Ende

// ============================================================
// 3D BOOK COVER TILT (nur Desktop / Pointer-Geräte)
// Ziel: .book-3d; setzt nur die Neigung, Ruhelage und Hover-Winkel
// kommen aus dem CSS. rotateY bleibt ≤ 0, damit nie die (fehlende)
// Rückenseite ins Bild dreht.
// ============================================================
if (window.matchMedia('(hover: hover)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('.book-teaser__cover-wrap, .book-entry__cover-col').forEach(wrap => {
    const book = wrap.querySelector('.book-3d');
    if (!book) return;

    wrap.addEventListener('mousemove', e => {
      const r = wrap.getBoundingClientRect();
      const x = ((e.clientX - r.left)  / r.width  - 0.5) * 2;
      const y = ((e.clientY - r.top)   / r.height - 0.5) * 2;
      book.classList.add('is-tilting');
      book.style.setProperty('--tilt-ry', `${x * 7}deg`);
      book.style.setProperty('--tilt-rx', `${-y * 6}deg`);
    });

    wrap.addEventListener('mouseleave', () => {
      book.classList.remove('is-tilting');
      book.style.removeProperty('--tilt-ry');
      book.style.removeProperty('--tilt-rx');
    });
  });
}

// ============================================================
// SEITENÜBERGANG Startseite → Bücher: Nur das Cover des angeklickten
// Buchs bekommt den Übergangsnamen; Gegenstück im <head> von buecher/.
// ============================================================
document.querySelectorAll('.book-teaser__actions a[href*="#"]').forEach(link => {
  link.addEventListener('click', () => {
    const book = link.closest('.book-teaser')?.querySelector('.book-3d');
    if (book) {
      book.style.viewTransitionName = 'buch-cover';
      // Navigation bleibt beim Übergang stehen (Gegenstück in buecher/index.html)
      const nav = document.querySelector('.nav');
      if (nav) nav.style.viewTransitionName = 'site-nav';
    }
  });
});

// Zurück aus dem Verlauf (bfcache): Namen wieder lösen
window.addEventListener('pageshow', () => {
  document.querySelectorAll('.book-teaser .book-3d').forEach(b => { b.style.viewTransitionName = ''; });
  const nav = document.querySelector('.nav');
  if (nav) nav.style.viewTransitionName = '';
});

// ============================================================
// TAGLINE-ROTATION (nur Hero / Startseite)
// ============================================================
(function () {
  const lines = document.querySelectorAll('.hero__tagline span');
  if (lines.length < 2) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let current = 0;
  setInterval(() => {
    lines[current].classList.remove('is-visible');
    lines[current].setAttribute('aria-hidden', 'true');
    current = (current + 1) % lines.length;
    lines[current].classList.add('is-visible');
    lines[current].removeAttribute('aria-hidden');
  }, 12000); // 10 s voll sichtbar + 2 s Crossfade
})();
