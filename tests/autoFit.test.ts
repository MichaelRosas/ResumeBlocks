import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AUTO_FIT_BUFFER_PX, autoFitCandidates, describeAutoFit, findAutoFit, LETTER_HEIGHT_PX } from '../src/state/autoFit.js'
import { isFormatting, standardFormatting } from '../src/formatting.js'
import type { ResumeFormatting } from '../src/types.js'

const relaxed: ResumeFormatting = { ...standardFormatting, font: 'lato', fontSize: 12, pageMargin: 0.75, lineSpacing: 1.5, sectionSpacing: 18, headerAlignment: 'left' }
const signal = () => new AbortController().signal

test('candidates preserve the design and stay within supported readable settings', () => {
  const original = structuredClone(relaxed)
  const candidates = autoFitCandidates(relaxed)
  assert.deepEqual(candidates[0], relaxed)
  assert.equal(candidates.length, 135)
  assert.deepEqual(candidates.at(-1), { ...relaxed, fontSize: 10, pageMargin: 0.5, lineSpacing: 1.2, sectionSpacing: 8 })
  assert.ok(candidates.every((candidate) => isFormatting(candidate)
    && candidate.font === relaxed.font && candidate.headerAlignment === relaxed.headerAlignment
    && candidate.fontSize <= relaxed.fontSize && candidate.pageMargin <= relaxed.pageMargin
    && candidate.lineSpacing <= relaxed.lineSpacing && candidate.sectionSpacing <= relaxed.sectionSpacing))
  assert.deepEqual(relaxed, original)
})

test('resumes that already fit keep their exact formatting, even near the page boundary', async () => {
  let trials = 0
  const result = await findAutoFit(relaxed, () => { trials++; return LETTER_HEIGHT_PX - 1 }, signal())
  assert.deepEqual(result, { status: 'already-fits' })
  assert.equal(trials, 1)
})

test('spacing is reduced before margins or text size, stopping at the first sufficient change', async () => {
  const result = await findAutoFit(relaxed, (candidate) => candidate.sectionSpacing <= 12 || candidate.fontSize < 12 ? 900 : 1100, signal())
  assert.deepEqual(result, { status: 'fitted', formatting: { ...relaxed, sectionSpacing: 12 } })
})

test('the search preserves font size and retains generous spacing when narrower margins suffice', async () => {
  const result = await findAutoFit(relaxed, (candidate) => candidate.pageMargin <= 0.65 ? 900 : 1100, signal())
  assert.deepEqual(result, { status: 'fitted', formatting: { ...relaxed, pageMargin: 0.65 } })
})

test('text shrinks only when other adjustments cannot fit, and never below 10 pt', async () => {
  const result = await findAutoFit(relaxed, (candidate) => candidate.fontSize <= 11.5 ? 900 : 1100, signal())
  assert.deepEqual(result, { status: 'fitted', formatting: { ...relaxed, fontSize: 11.5 } })
  let trials = 0
  const impossible = await findAutoFit({ ...standardFormatting }, (candidate) => {
    trials++
    assert.equal(candidate.fontSize, 10)
    assert.equal(candidate.pageMargin, 0.5)
    return 2000
  }, signal())
  assert.deepEqual(impossible, { status: 'cannot-fit' })
  assert.equal(trials, 4)
})

test('fitted output leaves a buffer for print rounding instead of barely fitting', async () => {
  const heights = [1100, LETTER_HEIGHT_PX - 1, LETTER_HEIGHT_PX - AUTO_FIT_BUFFER_PX]
  const result = await findAutoFit(relaxed, () => heights.shift()!, signal())
  assert.deepEqual(result, { status: 'fitted', formatting: { ...relaxed, sectionSpacing: 8 } })
})

test('aborted or invalid measurements never return formatting to apply', async () => {
  const controller = new AbortController()
  await assert.rejects(findAutoFit(relaxed, () => {
    controller.abort()
    return 900
  }, controller.signal), { name: 'AbortError' })
  for (const height of [NaN, Infinity, 0, -1]) {
    await assert.rejects(findAutoFit(relaxed, () => height, signal()), /Could not measure/)
  }
})

test('feedback describes actual adjustments without suggesting content changes', () => {
  assert.equal(describeAutoFit(relaxed, { ...relaxed, sectionSpacing: 12, pageMargin: 0.5 }), 'Fitted to one page with tighter section spacing, 0.5-inch margins.')
})
