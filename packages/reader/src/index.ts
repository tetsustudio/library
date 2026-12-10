export { Reader, PdfReader, EpubReader, MarkdownReader, type AutoReaderProps } from './reader.js'
export { DEFAULT_LABELS, LABEL_KEYS_ADDED_AFTER_0_1_0, format, formatRelativeTime, type ReaderLabels, type ReaderLabelKey, type ReaderLabelKeyAddedAfter010, type ResolvedReaderLabels } from './labels.js'
export { TranslateUnconfiguredError } from './lib/translate.js'
export { DEFAULT_ASSET_BASE_URL, resolveAssetUrls, type ReaderAssetUrls } from './lib/assets.js'
export { detectFormat } from './lib/format.js'
export { normalizeInitialSearch, pickSearchHit, MAX_INITIAL_QUERY_LENGTH } from './lib/initial-search.js'
export {
  decideInitialPosition,
  pageFromLocator,
  pageLocator,
  pagePercent,
  parseCacheEntry,
  serializeCacheEntry,
  type CacheEntry,
  type InitialDecision,
  type RemoteProgress,
} from './lib/progress.js'
export { tesseractWorkerOptions, type OcrPaths } from './lib/ocr.js'
export {
  ANNOTATION_NOTE_MAX,
  ANNOTATION_QUOTE_MAX,
  isRangeCfi,
  rangeStartCfi,
} from './lib/annotations.js'
export type {
  InitialProgress,
  InitialSearch,
  ProgressAck,
  ProgressReason,
  ReaderFormat,
  ReaderMode,
  ReaderPosition,
  ReaderProgressEvent,
  ReaderAnnotation,
  ReaderAnnotationDraft,
  ReaderAnnotations,
  ReaderProps,
  ReaderSpeechVoice,
  ReaderStorage,
  TocItem,
} from './types.js'
