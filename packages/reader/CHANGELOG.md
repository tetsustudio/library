# @tetsustudio/reader

## 0.3.0

### Minor Changes

- 982c3e7: Add `initialSearch` (EPUB): open the book with the search panel loaded and jump to the first match of a section. The initial search matches by words (punctuation between them is ignored) and its jump is not saved until the person moves. Search hits now carry `sectionIndex`.

## 0.2.0

### Minor Changes

- Read aloud: lock-screen and headphone controls through Media Session (title, author, chapter and cover, with play, pause, next and previous passage) and a sleep timer (end of chapter, 15, 30 or 60 minutes) that pauses and flushes the position. New optional props `author` and `coverUrl`, and new labels `sleepTimer`, `sleepTimerOff`, `sleepTimerChapter`, `sleepTimerMinutes`, `backgroundUnsupported`, `nextChunk` and `previousChunk`: apps that pass a full translated `labels` object have to add them. `voicesNote` no longer says that reading stops when the screen locks (that is now `backgroundUnsupported`, shown only when it applies).

## 0.1.0

### Minor Changes

- First release of `@tetsustudio/reader`, ported from glimpse: `PdfReader` (page, text and OCR views), `EpubReader` (search, read aloud, translation) and `Reader`, with `onProgress`/`initialProgress`, `translate`, `onExit`, `storage` and `labels` adapters, the `tetsu-reader-assets` bin for pdf.js and tesseract files, and token-based precompiled CSS.
