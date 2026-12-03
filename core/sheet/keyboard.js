// A phone keyboard covers the bottom of the page without resizing it. This marks <html> with
// `keyboard` and gives the style sheet the part still in sight.

// Browser bars coming and going change the height by less than this.
const KEYBOARD_MIN = 150;

export function watchKeyboard() {
  const view = window.visualViewport;
  if (!view) return;
  const { classList, style } = document.documentElement;
  function update() {
    // A pinch zoom also shrinks the view; only an unzoomed one means a keyboard.
    classList.toggle('keyboard', view.scale === 1 && window.innerHeight - view.height > KEYBOARD_MIN);
    style.setProperty('--view-top', `${view.offsetTop}px`);
    style.setProperty('--view-height', `${view.height}px`);
  }
  view.addEventListener('resize', update);
  view.addEventListener('scroll', update);
  update();
}
