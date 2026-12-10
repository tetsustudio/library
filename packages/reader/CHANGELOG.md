# @tetsustudio/reader

## 0.5.0

### Minor Changes

- Markdown: `MarkdownReader`, and `format="markdown"` in `Reader` (also detected from `.md` and `.markdown`). The file (GFM, footnotes, math as MathML, sanitized HTML) opens in the EPUB view, with its index, search, read aloud, themes and positions. `ReaderFormat` has the new value `markdown`. Its code loads on demand.

## 0.4.0

### Minor Changes

- a4930dc: EPUB highlights and notes: the optional `annotations` prop (`load`, `save`, `remove`) adds a "Highlight" action on the selection, paints the stored highlights in one color and opens a panel to edit the note or delete the highlight. New `initialLocator` prop to open the EPUB at a CFI (a highlighted passage) instead of the stored position. Also exports `ReaderAnnotation`, `ReaderAnnotationDraft`, `ReaderAnnotations`, `isRangeCfi`, `rangeStartCfi`, `ANNOTATION_QUOTE_MAX` and `ANNOTATION_NOTE_MAX`. Without either prop nothing changes.
  
  The 13 new label keys (`highlight`, `cancel`, `highlightTitle`, `noteLabel`, `notePlaceholder`, `saveNote`, `deleteHighlight`, `deleteHighlightConfirm`, `deleteHighlightYes`, `highlightSaveError`, `noteSaveError`, `highlightDeleteError`, `highlightsLoadError`) are optional in `ReaderLabels`, so a full `const labels: ReaderLabels = {...}` written for 0.1.0 still compiles; missing ones fall back to English. They are listed in the new export `LABEL_KEYS_ADDED_AFTER_0_1_0`. `ResolvedReaderLabels` is the type with every key required (what `DEFAULT_LABELS` is).
  
  Fix: the 7 voice label keys added in 0.2.0 (`sleepTimer`, `sleepTimerOff`, `sleepTimerChapter`, `sleepTimerMinutes`, `backgroundUnsupported`, `nextChunk`, `previousChunk`) were required in `ReaderLabels`, which broke a full label set typed for 0.1.0. They are optional now and listed in `LABEL_KEYS_ADDED_AFTER_0_1_0`.

## 0.3.0

### Minor Changes

- 982c3e7: Add `initialSearch` (EPUB): open the book with the search panel loaded and jump to the first match of a section. The initial search matches by words (punctuation between them is ignored) and its jump is not saved until the person moves. Search hits now carry `sectionIndex`.

## 0.2.0

### Minor Changes

- Read aloud: lock-screen and headphone controls through Media Session (title, author, chapter and cover, with play, pause, next and previous passage) and a sleep timer (end of chapter, 15, 30 or 60 minutes) that pauses and flushes the position. New optional props `author` and `coverUrl`, and new labels `sleepTimer`, `sleepTimerOff`, `sleepTimerChapter`, `sleepTimerMinutes`, `backgroundUnsupported`, `nextChunk` and `previousChunk`: apps that pass a full translated `labels` object have to add them. `voicesNote` no longer says that reading stops when the screen locks (that is now `backgroundUnsupported`, shown only when it applies).

## 0.1.0

### Minor Changes

- First release of `@tetsustudio/reader`, ported from glimpse: `PdfReader` (page, text and OCR views), `EpubReader` (search, read aloud, translation) and `Reader`, with `onProgress`/`initialProgress`, `translate`, `onExit`, `storage` and `labels` adapters, the `tetsu-reader-assets` bin for pdf.js and tesseract files, and token-based precompiled CSS.
