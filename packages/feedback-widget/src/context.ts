export type Kind = 'bug' | 'comment';

export interface ConsoleError {
  message: string;
  at: string;
}

export interface ReportContext {
  url: string;
  screen: string;
  app_version?: string;
  user_agent: string;
  viewport: string;
  locale: string;
  console_errors?: ConsoleError[];
}

export const MAX_CONSOLE_ERRORS = 20;
export const MAX_CONSOLE_MESSAGE = 500;

/** Decision 3: capture on for bugs, off for comments. */
export function captureDefault(kind: Kind): boolean {
  return kind === 'bug';
}

/** URL without hash, and without query except the params the app allows. */
export function sanitizeUrl(href: string, allowedParams: readonly string[] = []): string {
  const url = new URL(href);
  const kept = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (allowedParams.includes(key)) kept.append(key, value);
  }
  const query = kept.toString();
  return `${url.origin}${url.pathname}${query ? `?${query}` : ''}`;
}

export function parseList(value: string | null): string[] {
  return (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface ContextInput {
  href: string;
  urlParams: readonly string[];
  screen?: string | null;
  title: string;
  appVersion?: string | null;
  userAgent: string;
  width: number;
  height: number;
  locale: string;
  consoleErrors?: ConsoleError[] | null;
}

export function buildContext(input: ContextInput): ReportContext {
  const context: ReportContext = {
    url: sanitizeUrl(input.href, input.urlParams),
    screen: input.screen || input.title,
    user_agent: input.userAgent,
    viewport: `${Math.round(input.width)}x${Math.round(input.height)}`,
    locale: input.locale,
  };
  if (input.appVersion) context.app_version = input.appVersion;
  if (input.consoleErrors) context.console_errors = input.consoleErrors;
  return context;
}

export interface ConsoleBuffer {
  push(message: string, at?: Date): void;
  list(): ConsoleError[];
}

export function createConsoleBuffer(max = MAX_CONSOLE_ERRORS, maxLength = MAX_CONSOLE_MESSAGE): ConsoleBuffer {
  const entries: ConsoleError[] = [];
  return {
    push(message, at = new Date()) {
      entries.push({ message: message.slice(0, maxLength), at: at.toISOString() });
      if (entries.length > max) entries.splice(0, entries.length - max);
    },
    list: () => entries.map((e) => ({ ...e })),
  };
}

function describe(value: unknown): string {
  if (value instanceof Error) return String(value);
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** Wraps `console.error` and listens to `error` and `unhandledrejection`. Returns an uninstaller. */
export function installConsoleCapture(
  buffer: ConsoleBuffer,
  target: EventTarget,
  con: { error: (...args: unknown[]) => void } = console,
): () => void {
  const original = con.error;
  con.error = function (this: unknown, ...args: unknown[]) {
    buffer.push(args.map(describe).join(' '));
    return original.apply(this, args);
  };
  const onError = (event: Event) => {
    const e = event as ErrorEvent;
    buffer.push(e.message || describe(e.error));
  };
  const onRejection = (event: Event) => buffer.push(describe((event as PromiseRejectionEvent).reason));
  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    con.error = original;
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}
