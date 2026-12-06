import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { DEFAULT_LABELS, LABEL_KEYS_ADDED_AFTER_0_1_0 } from '../src/labels.js'

/**
 * The label keys of 0.1.0, frozen. A consumer may have typed a full
 * `const labels: ReaderLabels = {...}` with exactly these; a minor release
 * must keep that compiling, so every key added later is optional.
 */
const LABEL_KEYS_0_1_0 = [
  'back',
  'page',
  'of',
  'progressLabel',
  'loadingBook',
  'preparingPdf',
  'preparingPage',
  'pageSeparator',
  'ocrPageSeparator',
  'moreOptions',
  'searchTheBook',
  'contents',
  'voiceAndSpeed',
  'typeAndTheme',
  'fullscreen',
  'exitFullscreen',
  'savingPosition',
  'positionSaved',
  'bookNotAvailable',
  'bookNotAvailableDesc',
  'readingSettings',
  'themeLabel',
  'themeLight',
  'themeDark',
  'themeEink',
  'themeCustom',
  'backgroundColor',
  'textColor',
  'zoomLabel',
  'fontFamilyLabel',
  'moreFonts',
  'textSizeLabel',
  'lineSpacingLabel',
  'lineSpacingNarrow',
  'lineSpacingNormal',
  'lineSpacingWide',
  'alignmentLabel',
  'alignmentLeft',
  'alignmentJustify',
  'alignmentRight',
  'marginsLabel',
  'marginsNarrow',
  'marginsNormal',
  'marginsWide',
  'viewModePage',
  'viewModeText',
  'viewModeOcr',
  'extractingText',
  'errorExtractingText',
  'processingOcr',
  'ocrError',
  'tocTitle',
  'noChapters',
  'documentSections',
  'lastPage',
  'untitledChapter',
  'searchPlaceholder',
  'search',
  'searching',
  'searchHint',
  'noResults',
  'results',
  'close',
  'translateMenuLabel',
  'translateTitle',
  'translateToggleLabel',
  'translateTargetLabel',
  'translating',
  'translateStatusChecking',
  'translateStatusDownloading',
  'translateStatusReady',
  'translateStatusUnavailable',
  'translateStatusUnconfigured',
  'translateStatusError',
  'translateDetecting',
  'translateSameLanguage',
  'translatePageModeOnly',
  'syncing',
  'unsaved',
  'offlineLocal',
  'syncError',
  'synced',
  'syncPositionTitle',
  'syncPositionDesc',
  'positionOnDevice',
  'cloudPosition',
  'stayHere',
  'goToCloud',
  'timeUnknown',
  'timeJustNow',
  'timeMinutesAgo',
  'timeHoursAgo',
  'timeDaysAgo',
  'readAloud',
  'pause',
  'resume',
  'stop',
  'speed',
  'playSample',
  'needsConnection',
  'noVoices',
  'voicesNote',
  'serverVoiceNote',
] as const

describe('ReaderLabels compatibility with typed consumers', () => {
  it('every key of DEFAULT_LABELS is either a 0.1.0 key or listed as optional', () => {
    const known = new Set<string>([...LABEL_KEYS_0_1_0, ...LABEL_KEYS_ADDED_AFTER_0_1_0])
    const required = Object.keys(DEFAULT_LABELS).filter((key) => !known.has(key))
    expect(required).toEqual([])
  })

  it('no 0.1.0 key was removed', () => {
    for (const key of LABEL_KEYS_0_1_0) expect(DEFAULT_LABELS).toHaveProperty(key)
  })

  it('a full 0.1.0 label set still compiles as ReaderLabels', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const labelsModule = resolve(here, '../src/labels.ts').replace(/\\/g, '/')
    const dir = mkdtempSync(join(tmpdir(), 'reader-labels-compat-'))
    const body = LABEL_KEYS_0_1_0.map((key) => `  ${key}: 'x',`).join('\n')
    writeFileSync(
      join(dir, 'consumer.ts'),
      `import type { ReaderLabels } from '${labelsModule}'\nexport const labels: ReaderLabels = {\n${body}\n}\n`
    )
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          allowImportingTsExtensions: true,
        },
        files: ['consumer.ts'],
      })
    )
    const tsPackage = createRequire(import.meta.url).resolve('typescript/package.json')
    const tsc = join(dirname(tsPackage), 'bin', 'tsc')
    try {
      // On failure execFileSync throws with tsc's output (the missing key).
      execFileSync(process.execPath, [tsc, '-p', join(dir, 'tsconfig.json')], { encoding: 'utf8' })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }, 60_000)
})
