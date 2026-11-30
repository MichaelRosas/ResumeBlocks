import assert from 'node:assert/strict'
import { test } from 'node:test'
import { builderReducer, createInitialState } from '../src/state/builder.js'
import { decodeWorkspace } from '../src/state/workspaceStorage.js'
import { parseTailoringRequest, tailoringBlocks } from '../src/tailoring.js'
import { getVisibleBullets, isExcludedBulletIndices } from '../src/types.js'
import type { ResumeBlock } from '../src/types.js'

const block: ResumeBlock = { id: 'project', type: 'project', title: 'Course planner', subtitle: 'React', bullets: ['First item.', 'Second item.', 'First item.'] }
const description = 'Build accessible React applications and help students plan their coursework.'
function populated() {
  const state = builderReducer(createInitialState(), { type: 'saveBlock', block, includeInResume: true })
  return builderReducer(state, { type: 'createPreset', id: 'original', name: 'Original', description: '' })
}

test('old blocks include every item, and toggles target positions even when wording repeats', () => {
  assert.deepEqual(getVisibleBullets(block), block.bullets)
  const excluded = { ...block, excludedBulletIndices: [0] }
  assert.deepEqual(getVisibleBullets(excluded), ['Second item.', 'First item.'])
  assert.deepEqual(excluded.bullets, block.bullets)
  assert.deepEqual(getVisibleBullets({ ...block, excludedBulletIndices: [0, 1, 2] }), [])
})

test('bullet, plain text, and skills toggles save and restore independently across presets', () => {
  for (const type of ['project', 'skills'] as const) for (const contentFormat of ['bullets', 'paragraphs'] as const) {
    let state = populated()
    const selected = { ...block, type, contentFormat, excludedBulletIndices: [1] }
    state = builderReducer(state, { type: 'saveBlock', block: selected, includeInResume: true })
    assert.equal(state.modified, true)
    assert.deepEqual(state.presets[0].blocks[0], block)
    assert.deepEqual(getVisibleBullets(state.resumeBlocks[0]), ['First item.', 'First item.'])
    state = builderReducer(state, { type: 'createPreset', id: 'filtered', name: 'Filtered', description: '' })
    assert.notEqual(state.resumeBlocks[0].excludedBulletIndices, state.presets[1].blocks[0].excludedBulletIndices)
    assert.notEqual(state.resumeBlocks[0].excludedBulletIndices, state.blocks[0].excludedBulletIndices)
    state = builderReducer(state, { type: 'selectPreset', id: 'original' })
    assert.deepEqual(getVisibleBullets(state.resumeBlocks[0]), block.bullets)
    state = builderReducer(state, { type: 'selectPreset', id: 'filtered' })
    assert.deepEqual(state.resumeBlocks[0], selected)
    assert.equal(state.modified, false)
    assert.deepEqual(decodeWorkspace(JSON.stringify({ version: 4, state })).state, state)
  }
})

test('default and explicit all-included settings are equivalent for draft tracking', () => {
  const state = builderReducer(populated(), { type: 'saveBlock', block: { ...block, excludedBulletIndices: [] }, includeInResume: true })
  assert.equal(state.modified, false)
  const hidden = builderReducer(state, { type: 'saveBlock', block: { ...block, excludedBulletIndices: [1] }, includeInResume: true })
  assert.equal(hidden.modified, true)
  const restored = builderReducer(hidden, { type: 'saveBlock', block, includeInResume: true })
  assert.equal(restored.modified, false)
})

test('snapshot arrays remain independent of subsequent edits and caller mutations', () => {
  const input = { ...block, excludedBulletIndices: [1] }
  let state = builderReducer(populated(), { type: 'saveBlock', block: input, includeInResume: true })
  state = builderReducer(state, { type: 'updatePreset' })
  input.excludedBulletIndices.push(0)
  assert.deepEqual(state.blocks[0].excludedBulletIndices, [1])
  assert.deepEqual(state.resumeBlocks[0].excludedBulletIndices, [1])
  assert.deepEqual(state.presets[0].blocks[0].excludedBulletIndices, [1])
})

test('invalid stored indices require recovery rather than changing which text is printed', () => {
  const state = populated()
  for (const indices of [null, '1', [-1], [3], [0, 0], [0.5], [false], [NaN]]) {
    assert.equal(isExcludedBulletIndices(indices, block.bullets.length), false)
    const invalid = { ...block, excludedBulletIndices: indices }
    for (const content of [
      { ...state, blocks: [invalid] },
      { ...state, resumeBlocks: [invalid] },
      { ...state, presets: [{ ...state.presets[0], blocks: [invalid] }] },
    ]) assert.equal(decodeWorkspace(JSON.stringify({ version: 4, state: content })).issue, 'unreadable')
  }
  assert.equal(isExcludedBulletIndices(undefined, 3), true)
  assert.equal(isExcludedBulletIndices([2, 0], 3), true)
})

test('tailoring receives only included text and applying suggestions preserves item selections', () => {
  const selected = { ...block, excludedBulletIndices: [1] }
  const request = parseTailoringRequest({ jobDescription: description, blocks: tailoringBlocks([selected]), selectedIds: [block.id] })
  assert.deepEqual(request.blocks[0].bullets, ['First item.', 'First item.'])
  assert.equal(request.blocks[0].excludedBulletIndices, undefined)
  assert.deepEqual(selected.bullets, block.bullets)
  let state = builderReducer(createInitialState(), { type: 'saveBlock', block: selected, includeInResume: false })
  state = builderReducer(state, { type: 'applyTailoring', ids: [block.id] })
  assert.deepEqual(state.resumeBlocks[0], selected)
  assert.notEqual(state.resumeBlocks[0].excludedBulletIndices, state.blocks[0].excludedBulletIndices)
})
