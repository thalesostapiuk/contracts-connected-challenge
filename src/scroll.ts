// The form sits beside the contract on a wide screen and above it on a narrow one. These two helpers keep
// "bring this into view" from moving the page under the cursor.

/** True when the form and the contract are side by side (the layout's "lg" width). */
export const sideBySide = () => matchMedia('(min-width: 1024px)').matches;

/** Brings an element to the middle of the side panel. Side by side, only the panel scrolls and the page stays put. */
export function centreInPanel(el: Element | null | undefined) {
  if (!el) return;
  const panel = el.closest<HTMLElement>('.panel');
  if (panel && sideBySide()) {
    const top = el.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
    panel.scrollTo({ top: top - (panel.clientHeight - el.clientHeight) / 2, behavior: 'smooth' });
  } else el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
