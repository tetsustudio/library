# @tetsustudio/feedback-widget

## 0.3.0

### Minor Changes

- Published from tetsustudio/library on npm (it was on GitHub Packages from tetsu-services up to 0.2.0).
- `ticketProvider` property: the app supplies tickets itself instead of `ticket-url`, for ticket endpoints that need the app's own auth or transport.
- `open()` method: opens the dialog (or focuses the form) from the app's own menu; `false` while there is no ticket.
- `--tetsu-feedback-bottom` CSS variable: moves the floating button (and the dialog above it) up from the bottom edge.
