// Brings the chosen strip into view, only when it is cut: nothing moves under the finger. It leaves a cut strip
// at each side, so the row never looks complete when there is more. On a laptop the strips fit and it does nothing.
// It must not use anything from outside: it also runs as text, in the script below.
export function reach(row: HTMLElement, behavior: ScrollBehavior) {
  const strip = row.querySelector<HTMLElement>('[aria-checked="true"]')
  if (!strip || row.scrollWidth <= row.clientWidth) return
  const { offsetLeft: left, offsetWidth: width } = strip
  const peek = 0.3 * width
  const whole = Math.floor(row.clientWidth / width - 1)
  if (left < row.scrollLeft - 1) row.scrollTo({ left: left - peek, behavior })
  else if (left + width > row.scrollLeft + row.clientWidth + 1) row.scrollTo({ left: left - whole * width - peek, behavior })
}

// The server writes the default style. Right after the strips, this marks the saved one before the first paint.
export const stripScript = `(() => {
  for (const strip of document.querySelectorAll('.strip')) {
    const chosen = strip.dataset.strip === document.documentElement.dataset.style
    strip.setAttribute('aria-checked', chosen)
    strip.tabIndex = chosen ? 0 : -1
  }
  ;(${reach})(document.querySelector('.strips'), 'instant')
})()`
