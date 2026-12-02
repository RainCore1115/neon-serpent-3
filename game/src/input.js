// NEON SERPENT — keyboard and mouse input.
// One file, one job: translate keys and clicks into game intents.
// Handlers are injected by main.js; this module never touches game state.

const ARROW_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ']);

export function bindInput(handlers) {
  const onKeyDown = (event) => {
    if (ARROW_KEYS.has(event.key)) event.preventDefault();
    const key = event.key.toLowerCase();
    if (event.key === 'ArrowUp' || key === 'w') handlers.onDirection(0, -1);
    else if (event.key === 'ArrowDown' || key === 's') handlers.onDirection(0, 1);
    else if (event.key === 'ArrowLeft' || key === 'a') handlers.onDirection(-1, 0);
    else if (event.key === 'ArrowRight' || key === 'd') handlers.onDirection(1, 0);
    else if (event.key === 'Enter' || event.key === ' ') handlers.onConfirm();
    else if (key === 'r') handlers.onRestart();
    else if (key === 'p') handlers.onPause();
  };

  const onPointer = () => handlers.onConfirm();

  window.addEventListener('keydown', onKeyDown);
  document.addEventListener('pointerdown', onPointer);

  return function unbindInput() {
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('pointerdown', onPointer);
  };
}
