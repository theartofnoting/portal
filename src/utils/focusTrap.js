/**
 * Lightweight focus trap utility for accessible modal overlays (W1.2).
 * Keeps keyboard Tab cycling inside containerEl and returns focus safely on close.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

export function getFocusableElements(containerEl) {
  if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return [];
  return Array.from(containerEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
  );
}

export function handleFocusTrapTab(event, containerEl) {
  if (!event || event.key !== 'Tab' || !containerEl) return;
  const focusables = getFocusableElements(containerEl);
  if (focusables.length === 0) {
    event.preventDefault();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || !containerEl.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !containerEl.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

export function restoreFocusSafely(previousEl) {
  if (
    previousEl &&
    typeof previousEl.focus === 'function' &&
    document.contains(previousEl)
  ) {
    previousEl.focus();
  }
}
