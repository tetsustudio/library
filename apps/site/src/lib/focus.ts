// Moves the focus without moving the page. A layer that closes at the same time gives the focus back to its
// button a moment later, and that button may be hidden by then. On Back the browser itself drops the focus after
// `popstate`. So the target is asked for again in the next frame.
export function moveFocus(target: HTMLElement | null | undefined) {
  if (!target) return
  const focus = () => target.focus({ preventScroll: true })
  focus()
  requestAnimationFrame(() => {
    if (document.activeElement === document.body) focus()
  })
}
