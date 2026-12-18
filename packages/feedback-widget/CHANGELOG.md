# @tetsustudio/feedback-widget

## 0.4.0

### Minor Changes

- Form polish.
  
  - `--tetsu-feedback-accent-fg` CSS variable: text and icons on the accent (white by default), so a light accent no longer hides the label.
  - Kind choice is a styled pill control over real radios; the image is attached with a styled button that shows the file name. Buttons and pills follow the new `--tetsu-feedback-control-radius` (999px by default); borders derive from the foreground colour. New `--tetsu-feedback-error` and `--tetsu-feedback-success` variables.
  - New `::part()` hooks: `kinds`, `textarea`, `attach`, `file-name`, `error`, `send`, `status`.
  - An empty send shows the error under the text box with `aria-invalid`, `aria-describedby` and focus, and clears while typing.
  - Label and placeholder follow the selected kind (es and en).
  - Success is announced as a status; failures are an alert in the error colour, and an image upload failure says so. The text stays after a failure.
  - Placeholder text reaches 4.5:1 contrast; the radio group has its own accessible name.

## 0.3.0

### Minor Changes

- Published from tetsustudio/library on npm (it was on GitHub Packages from tetsu-services up to 0.2.0).
- `ticketProvider` property: the app supplies tickets itself instead of `ticket-url`, for ticket endpoints that need the app's own auth or transport.
- `open()` method: opens the dialog (or focuses the form) from the app's own menu; `false` while there is no ticket.
- `--tetsu-feedback-bottom` CSS variable: moves the floating button (and the dialog above it) up from the bottom edge.
