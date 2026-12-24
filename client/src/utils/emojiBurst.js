export const fireEmojiBurst = (emoji = '🎉') => {
  if (typeof window === 'undefined') return;

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.bottom = '80px';
  container.style.right = '40px';
  container.style.pointerEvents = 'none';
  container.style.zIndex = '9999';
  document.body.appendChild(container);

  const count = 12;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.innerText = emoji;
    el.style.position = 'absolute';
    el.style.fontSize = `${Math.floor(Math.random() * 16) + 24}px`;
    el.style.userSelect = 'none';
    el.style.transition = 'all 1.6s cubic-bezier(0.1, 0.8, 0.3, 1)';
    el.style.opacity = '1';
    el.style.transform = `translate(0, 0) scale(0.5)`;
    container.appendChild(el);

    const destX = (Math.random() - 0.5) * 200;
    const destY = -Math.random() * 260 - 80;
    const rot = (Math.random() - 0.5) * 60;

    setTimeout(() => {
      el.style.transform = `translate(${destX}px, ${destY}px) rotate(${rot}deg) scale(1.2)`;
      el.style.opacity = '0';
    }, 20);
  }

  setTimeout(() => {
    container.remove();
  }, 1800);
};
