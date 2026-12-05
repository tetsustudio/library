import { defineTetsuFeedback } from './element.ts';

export { defineTetsuFeedback, TAG_NAME, TetsuFeedbackElement } from './element.ts';
export {
  buildContext,
  captureDefault,
  createConsoleBuffer,
  installConsoleCapture,
  MAX_CONSOLE_ERRORS,
  MAX_CONSOLE_MESSAGE,
  parseList,
  sanitizeUrl,
  type ConsoleBuffer,
  type ConsoleError,
  type ContextInput,
  type Kind,
  type ReportContext,
} from './context.ts';
export { collectMaskRects, MASK_COLOR, MASK_SELECTOR, paintRects, type Rect } from './mask.ts';
export { stringsFor, type Strings } from './strings.ts';

defineTetsuFeedback();
