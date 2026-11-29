/* dev-only layout audit: reports overlapping text blocks at every chapter stop */
// @ts-nocheck
window.__audit = async function () {
  const L = { aperture: 2.2, light: 3.6, 'light-matter': 2.4, matter: 3.2, 'matter-sound': 1.8, sound: 2.6, 'sound-computation': 1.8, computation: 2.6, works: 3, practice: 3.4, coda: 2.2 };
  const go = (id, p) => {
    let acc = 0;
    for (const k in L) { if (k === id) break; acc += L[k]; }
    const y = (acc + L[id] * p) * innerHeight;
    window.scrollTo(0, y);
    __world.scroll.y = y;
    __world.scroll.sy = y;
  };
  const stops = [
    ['aperture', 0.02], ['aperture', 0.3], ['light', 0.14], ['light', 0.45], ['light', 0.72],
    ['light-matter', 0.5], ['matter', 0.45], ['matter-sound', 0.5], ['sound', 0.45],
    ['sound-computation', 0.5], ['computation', 0.5], ['works', 0.3], ['works', 0.7],
    ['practice', 0.2], ['practice', 0.5], ['practice', 0.82], ['coda', 0.8],
  ];
  const SEL = [
    '.topbar .wordmark', '.topbar__commission', '.sound-toggle', '.index__item',
    '.aperture__phen', '.aperture__cue-wrap', '.aperture__kicker', '.aperture__manifesto',
    '.chapter__no', '.readout', '.frame__title > *', '.light__line', '.note',
    '.works__list', '.works__plate-wrap', '.works__caption', '.practice__page > *',
    '.coda__enter', '.coda__foot > *', '.coda__inside > *', '.glyph',
  ].join(',');
  const visible = (el) => {
    let o = 1;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.visibility === 'hidden' || cs.display === 'none') return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const out = [];
  for (const [id, p] of stops) {
    go(id, p);
    await new Promise((r) => setTimeout(r, 900));
    const els = [...document.querySelectorAll(SEL)]
      .filter((e) => visible(e) > 0.15)
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter((x) => x.r.width > 1 && x.r.height > 1);
    const name = (e) => (e.className && typeof e.className === 'string' ? e.className.split(' ')[0] : e.tagName) + (e.textContent ? ':' + e.textContent.trim().slice(0, 14) : '');
    const issues = [];
    for (let i = 0; i < els.length; i++) {
      const a = els[i];
      // off-screen check
      if (a.r.left < -1 || a.r.right > innerWidth + 1 || a.r.bottom > innerHeight + 1 || a.r.top < -1) {
        if (!a.e.classList.contains('glyph')) issues.push('OFFSCREEN ' + name(a.e) + ` [${a.r.left|0},${a.r.top|0},${a.r.right|0},${a.r.bottom|0}]`);
      }
      for (let j = i + 1; j < els.length; j++) {
        const b = els[j];
        if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
        if (a.e.classList.contains('glyph') && b.e.classList.contains('glyph')) continue;
        const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
        const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
        if (ix > 3 && iy > 3) issues.push(name(a.e) + ' × ' + name(b.e));
      }
    }
    if (issues.length) out.push(`${id}@${p}: ` + [...new Set(issues)].join(' | '));
  }
  return `${innerWidth}x${innerHeight}\n` + (out.join('\n') || 'no collisions');
};
export {};
