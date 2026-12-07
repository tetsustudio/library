---
"@tetsustudio/reader": minor
---

EPUB highlights and notes: the optional `annotations` prop (`load`, `save`, `remove`) adds a "Highlight" action on the selection, paints the stored highlights in one color and opens a panel to edit the note or delete the highlight. New `initialLocator` prop to open the EPUB at a CFI (a highlighted passage) instead of the stored position. Also exports `ReaderAnnotation`, `ReaderAnnotationDraft`, `ReaderAnnotations`, `isRangeCfi`, `rangeStartCfi`, `ANNOTATION_QUOTE_MAX` and `ANNOTATION_NOTE_MAX`. Without either prop nothing changes.

The 13 new label keys (`highlight`, `cancel`, `highlightTitle`, `noteLabel`, `notePlaceholder`, `saveNote`, `deleteHighlight`, `deleteHighlightConfirm`, `deleteHighlightYes`, `highlightSaveError`, `noteSaveError`, `highlightDeleteError`, `highlightsLoadError`) are optional in `ReaderLabels`, so a full `const labels: ReaderLabels = {...}` written for 0.1.0 still compiles; missing ones fall back to English. They are listed in the new export `LABEL_KEYS_ADDED_AFTER_0_1_0`. `ResolvedReaderLabels` is the type with every key required (what `DEFAULT_LABELS` is).

Fix: the 7 voice label keys added in 0.2.0 (`sleepTimer`, `sleepTimerOff`, `sleepTimerChapter`, `sleepTimerMinutes`, `backgroundUnsupported`, `nextChunk`, `previousChunk`) were required in `ReaderLabels`, which broke a full label set typed for 0.1.0. They are optional now and listed in `LABEL_KEYS_ADDED_AFTER_0_1_0`.
