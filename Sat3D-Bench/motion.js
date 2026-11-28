const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const running = new Map();

function animate(element, frames, timing) {
  running.get(element)?.cancel();
  if (motionPreference.matches || !element.animate) return null;
  const animation = element.animate(frames, timing);
  running.set(element, animation);
  const clear = () => {
    if (running.get(element) === animation) running.delete(element);
  };
  animation.addEventListener('finish', clear, { once: true });
  animation.addEventListener('cancel', clear, { once: true });
  return animation;
}

export function fadeInContent(element, duration = 420) {
  animate(element, [{ opacity: 0 }, { opacity: 1 }], {
    duration, easing: 'cubic-bezier(.22,1,.36,1)'
  });
}

export function initPageMotion() {
  if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
  const targets = [...document.querySelectorAll(
    '.hero > *, .explore-section > .section-top, .explore-section > .section-intro, #explorer, #scene-strip, #raw-explorer, #raw-scene-strip, #raw-quality-note, ' +
    '.abstract-section > *, .method-section .container > *, #experiments > *, ' +
    '.dataset-section .container > *, .curation-section > *, .closing, footer'
  )];
  let entered = new WeakSet();

  function show(element, delay) {
    if (entered.has(element)) return;
    entered.add(element);
    if (element.contains(document.activeElement)) {
      element.dataset.reveal = 'visible';
      return;
    }
    element.dataset.reveal = 'entering';
    const animation = animate(element, [
      { opacity: 0, transform: 'translateY(16px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 720, delay, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    const finish = () => {
      if (element.dataset.reveal === 'entering') element.dataset.reveal = 'visible';
    };
    if (!animation) finish();
    else {
      animation.addEventListener('finish', finish, { once: true });
    }
  }

  // Separate enter/leave boundaries prevent animation restarts near the viewport edge.
  const enterObserver = new IntersectionObserver(entries => {
    if (motionPreference.matches) return;
    entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
      show(entry.target, Math.min(index * 55, 220));
    });
  }, { rootMargin: '-88px 0px -24px 0px', threshold: 0 });
  const leaveObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) continue;
      entry.target.dataset.reveal = 'outside';
      entered.delete(entry.target);
      running.get(entry.target)?.cancel();
    }
  }, { rootMargin: '88px 0px', threshold: 0 });

  function configure() {
    enterObserver.disconnect();
    leaveObserver.disconnect();
    running.forEach(animation => animation.cancel());
    entered = new WeakSet();
    for (const element of targets) {
      element.dataset.reveal = motionPreference.matches ? 'visible' : 'outside';
      if (!motionPreference.matches) {
        enterObserver.observe(element);
        leaveObserver.observe(element);
      }
    }
  }

  function keepVisible(element) {
    if (!element) return;
    element.dataset.reveal = 'visible';
    entered.add(element);
    running.get(element)?.cancel();
  }
  document.addEventListener('focusin', event => keepVisible(event.target.closest('[data-reveal]')));
  motionPreference.addEventListener('change', configure);
  configure();
}
