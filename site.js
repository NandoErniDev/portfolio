(() => {
  'use strict';
  const root = document.documentElement;
  const screen = document.querySelector('.screen');
  if (!screen) return;
  const canvas = document.querySelector('.field');
  const poster = document.querySelector('.poster');
  const cover = document.querySelector('.cover');
  const controls = document.querySelector('.cover-tools');
  const motion = document.querySelector('.motion');
  const icon = motion.querySelector('use');
  const profile = document.getElementById('profile');
  const projects = document.getElementById('projects');
  const projectsLink = document.querySelector('nav a[href="#projects"]');
  const profileLink = document.querySelector('nav a[href="#profile"]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const clamp = value => Math.min(1, Math.max(0, value));
  const smooth = value => {
    const n = clamp(value);
    return n * n * (3 - 2 * n);
  };
  let scene, width = 0, height = 0, ratio = 0, frame = 0;
  let active = false, paused = false, elapsed = 0, previousTime = 0, lastDraw = 0;
  let progress = 0, target = 0, aimX = 0, aimY = 0, px = 0, py = 0;
  let inView = true, dirty = true, showCover = true;

  function setHeader() {
    document.body.classList.toggle('scrolled', window.scrollY > 28);
    const threshold = window.innerHeight * .40;
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const projectsTop = projects.getBoundingClientRect().top;
    // Both sections can be visible at once on tall screens: keep a followed
    // Projects link current while its start is still in view.
    const atProjectsAnchor = window.location.hash === '#projects' && projectsTop >= -1 && projectsTop <= threshold;
    const isProfile = !atProjectsAnchor && (atEnd || profile.getBoundingClientRect().top <= threshold);
    const isProjects = !isProfile && projectsTop <= threshold;
    for (const [link, current] of [[projectsLink, isProjects], [profileLink, isProfile]]) {
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  function schedule() {
    if (active && width && height && !document.hidden && inView && !frame) frame = requestAnimationFrame(render);
  }
  function updateScroll() {
    setHeader();
    if (!active) return;
    target = clamp(window.scrollY / Math.max(1, height * 1.04));
    const visible = target < .59;
    if (showCover !== visible) {
      showCover = visible;
      cover.inert = !visible;
    }
    controls.inert = target > .105;
    screen.style.setProperty('--title-shift', Math.round(smooth(target / .58) * width * .52) + 'px');
    screen.style.setProperty('--control-shift', Math.round(smooth(target / .18) * 120) + 'px');
    const remaining = 1 - smooth((target - .30) / .67);
    projects.style.setProperty('--entry-lift', Math.round(remaining * 27) + 'px');
    schedule();
  }
  function resize() {
    if (!active) { setHeader(); return; }
    const w = screen.clientWidth, h = screen.clientHeight;
    if (!w || !h) { stopFrame(); setHeader(); return; }
    const d = Math.min(window.devicePixelRatio || 1, w < 700 ? 1.65 : 1.45);
    if (width !== w || height !== h || ratio !== d) {
      width = w; height = h; ratio = d;
      scene.resize(w, h, d);
      dirty = true;
    }
    updateScroll();
  }
  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0; previousTime = 0;
  }
  function render(now) {
    frame = 0;
    if (!active || !inView || document.hidden) return;
    const dt = previousTime ? Math.min((now - previousTime) / 1000, .09) : 1 / 60;
    previousTime = now;
    const moving = Math.abs(progress - target) > .00012;
    const settling = Math.abs(px - aimX) + Math.abs(py - aimY) > .0009;
    const ease = 1 - Math.exp(-dt * 18);
    progress = moving ? progress + (target - progress) * ease : target;
    px += (aimX - px) * ease; py += (aimY - py) * ease;
    const live = !paused && target < .997;
    if (live) elapsed += dt;
    // Every frame while scrolling; the quieter idle drift settles to 30 fps.
    if (dirty || moving || settling || now - lastDraw >= 32) {
      scene.draw(progress, elapsed, px, py);
      lastDraw = now; dirty = false;
    }
    if (live || moving || settling) schedule();
    else previousTime = 0;
  }
  function makeLayer(w, h) {
    const layer = document.createElement('canvas');
    layer.width = w; layer.height = h;
    return layer;
  }
  function setPreference() {
    stopFrame();
    if (!scene && !calm.matches && typeof createConstellation === 'function') {
      try {
        scene = createConstellation(canvas, makeLayer);
      } catch { scene = null; }
    }
    active = Boolean(scene) && !calm.matches;
    root.classList.toggle('js-motion', active);
    canvas.hidden = !active; poster.hidden = active; motion.hidden = !active;
    cover.inert = false; controls.inert = false; showCover = true;
    if (active) {
      resize(); progress = target;
      // Paint synchronously so a restored scroll position and the first frame agree.
      if (screen.clientWidth && screen.clientHeight) {
        scene.draw(progress, elapsed, px, py); dirty = false;
        schedule();
      }
    } else {
      screen.style.removeProperty('--title-shift'); screen.style.removeProperty('--control-shift');
      projects.style.removeProperty('--entry-lift');
      setHeader();
    }
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    const label = paused ? 'Resume animation' : 'Pause animation';
    motion.setAttribute('aria-label', label); motion.title = label;
    icon.setAttribute('href', paused ? '#play' : '#pause'); dirty = true; schedule();
  });
  screen.addEventListener('pointermove', event => {
    if (!active || paused || !finePointer.matches || event.pointerType === 'touch') return;
    aimX = event.clientX / width * 2 - 1; aimY = event.clientY / height * 2 - 1;
    schedule();
  });
  screen.addEventListener('pointerleave', () => {
    if (paused) return;
    aimX = 0; aimY = 0; schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else { dirty = true; schedule(); }
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) stopFrame();
      else { dirty = true; schedule(); }
    });
    observer.observe(screen);
  }
  window.addEventListener('hashchange', resize);
  window.addEventListener('resize', resize, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(screen);
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('pageshow', () => { resize(); dirty = true; schedule(); });
  calm.addEventListener('change', setPreference);
  setPreference();
})();
