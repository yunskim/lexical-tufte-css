// Optional keyboard enhancement for the static article's scrollable tables.
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;

  const region = event.target;
  if (!(region instanceof HTMLElement) ||
      !region.matches('.tufte-article .table-wrapper[tabindex="0"]') ||
      region.scrollWidth <= region.clientWidth) return;

  const previous = region.scrollLeft;
  // Use physical left/right, including the negative scroll range in RTL.
  region.scrollLeft += event.key === 'ArrowRight' ? 48 : -48;
  if (region.scrollLeft !== previous) event.preventDefault();
});
