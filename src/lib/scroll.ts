export function scrollToScreenTop() {
  const reset = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.scrollingElement?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  };

  reset();
  requestAnimationFrame(reset);
  window.setTimeout(reset, 80);
}
