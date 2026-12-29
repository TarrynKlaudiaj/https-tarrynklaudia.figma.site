/* Everything here is an enhancement: the page is complete without it. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('rv-on'); e.target.classList.remove('rv-wait'); io.unobserve(e.target);
    }), { rootMargin: '0px 0px -6% 0px' });
    // Hide only what is still well below the fold, so nothing visible ever blinks.
    const els = [...document.querySelectorAll('[data-rv]')];
    const below = els.filter(el => el.getBoundingClientRect().top > innerHeight * 1.15);
    below.forEach(el => { el.classList.add('rv-wait'); io.observe(el); });
  }
  const links = [...document.querySelectorAll('[data-zoom]')];
  if (!links.length || !window.HTMLDialogElement) return;
  const d = document.createElement('dialog');
  d.setAttribute('aria-label', 'Artwork viewer');
  d.innerHTML = '<div class="bar"><button data-a="x">Close</button></div><img alt=""><div class="bot"><button data-a="p">Previous</button><p></p><button data-a="n">Next</button></div>';
  document.body.append(d);
  const img = d.querySelector('img'), cap = d.querySelector('p');
  let i = 0;
  const show = n => {
    i = (n + links.length) % links.length;
    const t = links[i].querySelector('img');
    img.src = links[i].href; img.alt = t.alt; cap.textContent = t.alt;
  };
  links.forEach((a, n) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); show(n); d.showModal();
  }));
  d.addEventListener('click', e => {
    const a = e.target.dataset.a;
    if (a === 'p') show(i - 1); else if (a === 'n') show(i + 1); else if (a === 'x' || e.target === d) d.close();
  });
  d.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  d.addEventListener('close', () => { img.removeAttribute('src'); links[i].focus(); });
})();
