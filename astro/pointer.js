// Mouse and touch on the 3D picture: drag to look around, pinch or wheel to zoom, tap to choose.
const TAP_PX = 9;
const TAP_MS = 450;
const WHEEL_STEP = 1.12;

export function createPointer(canvas, { onDrag, onZoom, onTap }) {
  const fingers = new Map();
  let travelled = 0;
  let pressed = 0;
  canvas.style.touchAction = 'none';

  const spread = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    if (!fingers.size) {
      travelled = 0;
      pressed = performance.now();
    }
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // A second finger is a pinch, never a tap.
    if (fingers.size > 1) travelled = Infinity;
  });

  canvas.addEventListener('pointermove', (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    const dx = event.clientX - finger.x;
    const dy = event.clientY - finger.y;
    const before = fingers.size === 2 ? spread() : 0;
    finger.x = event.clientX;
    finger.y = event.clientY;
    if (fingers.size === 2) {
      const after = spread();
      if (before > 0 && after > 0) onZoom(before / after);
      return;
    }
    travelled += Math.hypot(dx, dy);
    if (travelled > TAP_PX) onDrag(dx, dy);
  });

  function release(event) {
    if (!fingers.delete(event.pointerId) || fingers.size) return;
    const tapped = event.type === 'pointerup' && travelled <= TAP_PX && performance.now() - pressed < TAP_MS;
    if (tapped) onTap(event.clientX, event.clientY);
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    onZoom(event.deltaY > 0 ? WHEEL_STEP : 1 / WHEEL_STEP);
  }, { passive: false });
}
