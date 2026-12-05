/* Club Nonchalance — maquette : titres animés, apparitions au défilement, menu, galerie, balados. */
(() => {
  document.documentElement.classList.add('js');
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* titres : chaque mot dans un masque, il monte à son tour */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* apparition au défilement */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const targets = $$('[data-split], [data-reveal]');
  targets.forEach((el) => io.observe(el));
  /* sécurité : ce qui est déjà à l'écran au chargement s'anime tout de suite, et tout finit par apparaître */
  const inView = () => targets.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * .95 && r.bottom > 0) el.classList.add('is-in');
  });
  setTimeout(inView, 120);
  addEventListener('scroll', inView, { passive: true });

  /* en-tête : se cache en descendant, revient en remontant */
  const hd = document.querySelector('.hd');
  /* bandeau d'annonce : le menu se pose dessous, puis remonte en haut quand le bandeau sort de l'écran */
  /* (la place sous le bandeau est gérée en CSS par .hd-wrap, collé par le navigateur) */
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - lastY) < 8) return; /* ignore les petits rebonds du défilement sur téléphone */
    hd.classList.toggle('is-hidden', y > 200 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  }, { passive: true });

  /* menu : pastille blanche qui glisse sous le lien survolé */
  const nav = document.querySelector('.nav');
  if (nav) {
    const blob = nav.querySelector('.nav-blob');
    const on = nav.querySelector('a.is-on');
    const go = (a) => {
      $$('a', nav).forEach((x) => x.classList.toggle('is-hot', x === a));
      if (!a) { blob.style.opacity = 0; return; }
      blob.style.opacity = 1; blob.style.width = a.offsetWidth + 'px';
      blob.style.transform = `translateX(${a.offsetLeft}px)`;
    };
    requestAnimationFrame(() => go(on));
    document.fonts.ready.then(() => go(on));
    addEventListener('resize', () => go(on));
    $$('a', nav).forEach((a) => a.addEventListener('mouseenter', () => go(a)));
    /* si la souris est déjà sur un lien au chargement, la pastille la rejoint au premier mouvement */
    nav.addEventListener('mousemove', (ev) => {
      const a = ev.target.closest('a');
      if (a && !a.classList.contains('is-hot')) go(a);
    });
    nav.addEventListener('mouseleave', () => go(on));
  }
  const burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });

  /* accueil : bandes de photos des membres ; chaque photo glisse doucement de haut en bas à sa vitesse au défilement */
  const fls = $$('.fl');
  /* seulement à la souris : sur écran tactile le défilement va plus vite que le calcul et les photos tremblent */
  fls.forEach((f) => f.style.setProperty('--sp', (+f.dataset.speed * 50).toFixed(1) + 'px'));
  /* navigateurs récents (dont Safari iOS 26) : le mouvement est fait en CSS, lié au défilement par le navigateur (.fl dans site.css), sans aucun tremblement.
     Sinon, calcul au défilement, seulement à la souris (sur écran tactile il tremblait). */
  const cssScroll = window.CSS && CSS.supports('animation-timeline: view()');
  if (fls.length && !cssScroll && matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const move = () => {
      fls.forEach((f) => {
        const r = f.parentElement.getBoundingClientRect();
        if (r.bottom < -300 || r.top > innerHeight + 300) return;
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight));
        f.style.transform = `translate3d(0, ${(p * +f.dataset.speed * 50).toFixed(1)}px, 0)`;
      });
    };
    let tick = 0; const ask = () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; move(); }); };
    move(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  }

  /* balados : la vidéo YouTube ne se charge qu'au clic */
  $$('.yt').forEach((el) => el.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.id}?autoplay=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    el.append(f);
  }, { once: true }));

  /* galerie : visionneuse plein écran */
  const pics = $$('.masonry .media img');
  if (pics.length) {
    const lb = document.createElement('div'); lb.className = 'lb';
    lb.innerHTML = '<img alt=""><button class="x" aria-label="Fermer">✕</button><button class="pv" aria-label="Précédente">←</button><button class="nx" aria-label="Suivante">→</button>';
    document.body.append(lb);
    const big = lb.querySelector('img');
    let k = 0;
    const show = (n) => { k = (n + pics.length) % pics.length; big.src = pics[k].src; lb.classList.add('is-open'); };
    pics.forEach((p, n) => p.parentElement.addEventListener('click', () => show(n)));
    lb.querySelector('.x').onclick = () => lb.classList.remove('is-open');
    lb.querySelector('.pv').onclick = (e) => { e.stopPropagation(); show(k - 1); };
    lb.querySelector('.nx').onclick = (e) => { e.stopPropagation(); show(k + 1); };
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.classList.remove('is-open'); });
    addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') lb.classList.remove('is-open');
      if (e.key === 'ArrowLeft') show(k - 1);
      if (e.key === 'ArrowRight') show(k + 1);
    });
  }

  /* formulaire de la maquette : pas d'envoi */
  /* ---------- infolettre : envoi à l'outil choisi (adresse dans INFOLETTRE de build.py), sans quitter la page */
  $$('.form').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = f.querySelector('.btn');
    if (!f.getAttribute('action')) { b.textContent = 'Inscriptions bientôt ouvertes'; return; }
    b.disabled = true; b.textContent = 'Envoi…';
    try {
      await fetch(f.action, { method: 'POST', body: new URLSearchParams(new FormData(f)), mode: 'no-cors' });
      b.textContent = 'Merci, à très vite !';
      f.querySelectorAll('input:not([type=hidden])').forEach((i) => { i.value = ''; });
    } catch (err) {
      b.disabled = false; b.textContent = 'Oups, réessayez';
    }
  }));
  /* ---------- bandeau des témoins (comme ranko.ca) : Accepter et Refuser pèsent pareil ; Google Analytics seulement après « Accepter » */
  const box = document.querySelector('.consent');
  if (box) {
    const id = box.dataset.ga, KEY = 'nonchalance-consent';
    const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
    const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* navigation privée : on redemandera */ } };
    const loadGA = () => {
      if (!id || window.gtag) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', id);
      const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
      document.head.append(s);
    };
    const dropGA = () => document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => n.startsWith('_ga'))
      .forEach((n) => ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')].forEach((d) => {
        document.cookie = `${n}=; Max-Age=0; path=/${d ? '; domain=' + d : ''}`;
      }));
    const show = (on) => { box.hidden = !on; };
    const choice = get();
    if (choice === 'yes') loadGA(); else if (choice !== 'no') show(true);
    box.querySelector('[data-consent="yes"]').addEventListener('click', () => { save('yes'); show(false); loadGA(); });
    box.querySelector('[data-consent="no"]').addEventListener('click', () => {
      const had = get() === 'yes'; save('no'); show(false);
      if (had) { dropGA(); location.reload(); }
    });
    document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', () => show(true)));
  }
})();
