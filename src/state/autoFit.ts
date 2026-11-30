import type { ResumeFormatting } from '../types.js'
import { fontSizes, lineSpacings, pageMargins, sectionSpacings } from '../formatting.js'

export const LETTER_HEIGHT_PX = 11 * 96
export const AUTO_FIT_BUFFER_PX = 6

export type AutoFitResult =
  | { status: 'already-fits' | 'cannot-fit' }
  | { status: 'fitted'; formatting: ResumeFormatting }

// Preserve text size first, then margins, then line spacing. Within each
// group try the least compressed settings first, including the original.
export function autoFitCandidates(original: ResumeFormatting): ResumeFormatting[] {
  const descending = (values: number[], current: number) => values.filter((value) => value <= current).sort((a, b) => b - a)
  return descending(fontSizes, original.fontSize).flatMap((fontSize) =>
    descending(pageMargins.map((option) => option.value), original.pageMargin).flatMap((pageMargin) =>
      descending(lineSpacings.map((option) => option.value), original.lineSpacing).flatMap((lineSpacing) =>
        descending(sectionSpacings.map((option) => option.value), original.sectionSpacing).map((sectionSpacing) =>
          ({ ...original, fontSize, pageMargin, lineSpacing, sectionSpacing })),
      ),
    ),
  )
}

export async function findAutoFit(
  original: ResumeFormatting,
  measure: (formatting: ResumeFormatting) => number | Promise<number>,
  signal: AbortSignal,
): Promise<AutoFitResult> {
  for (const [index, formatting] of autoFitCandidates(original).entries()) {
    signal.throwIfAborted()
    const height = await measure(formatting)
    signal.throwIfAborted()
    if (!Number.isFinite(height) || height <= 0) throw new Error('Could not measure the resume.')
    if (index === 0 && height <= LETTER_HEIGHT_PX + 0.5) return { status: 'already-fits' }
    if (height <= LETTER_HEIGHT_PX - AUTO_FIT_BUFFER_PX) return { status: 'fitted', formatting }
  }
  return { status: 'cannot-fit' }
}

export function describeAutoFit(before: ResumeFormatting, after: ResumeFormatting): string {
  const changes: string[] = []
  if (before.sectionSpacing !== after.sectionSpacing) changes.push('tighter section spacing')
  if (before.lineSpacing !== after.lineSpacing) changes.push('tighter line spacing')
  if (before.pageMargin !== after.pageMargin) changes.push(`${after.pageMargin}-inch margins`)
  if (before.fontSize !== after.fontSize) changes.push(`${after.fontSize} pt text`)
  return `Fitted to one page with ${changes.join(', ')}.`
}
