import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sortBlocks } from '../src/state/blockSorting.js'
import { builderReducer, createInitialState } from '../src/state/builder.js'
import { decodeWorkspace } from '../src/state/workspaceStorage.js'
import { defaultSectionOrder } from '../src/types.js'
import type { BlockType, ResumeBlock } from '../src/types.js'
import { orderBySection } from '../src/tailoring.js'

const block = (id: string, date?: string, type: BlockType = 'project'): ResumeBlock => ({ id, title: id, subtitle: '', type, date, bullets: [] })
const ids = (blocks: ResumeBlock[]) => blocks.map((item) => item.id)

test('date sorting uses range endings, recognizes ongoing work, and keeps undated blocks last', () => {
  const blocks = [block('undated'), block('older', 'Sep 2023 – May 2024'), block('ongoing', '2022 – Present'), block('newer', 'January–August 2025'), block('unrecognized', 'last summer'), block('numeric', '06/2024 – 08/2024')]
  const original = structuredClone(blocks)
  assert.deepEqual(ids(sortBlocks(blocks, 'date-desc')), ['ongoing', 'newer', 'numeric', 'older', 'undated', 'unrecognized'])
  assert.deepEqual(ids(sortBlocks(blocks, 'date-asc')), ['older', 'numeric', 'newer', 'ongoing', 'undated', 'unrecognized'])
  assert.deepEqual(blocks, original)
})

test('date sorting supports expected, year-only, and ISO dates with title ties', () => {
  const blocks = [block('B', '2025'), block('Expected', 'Expected May 2027'), block('ISO', '2025-06-15'), block('A', '2025')]
  assert.deepEqual(ids(sortBlocks(blocks, 'date-desc')), ['Expected', 'A', 'B', 'ISO'])
  assert.deepEqual(ids(sortBlocks([block('B', 'Present'), block('A', 'Present')], 'date-desc')), ['A', 'B'])
  assert.deepEqual(ids(sortBlocks([block('range', '2023-2025'), block('older', '2024')], 'date-desc')), ['range', 'older'])
})

test('category and natural title sorting leave the input untouched', () => {
  const blocks = [block('Project 10'), block('Skills', undefined, 'skills'), block('Project 2'), block('Degree', undefined, 'education')]
  assert.deepEqual(ids(sortBlocks(blocks, 'category')), ['Degree', 'Project 2', 'Project 10', 'Skills'])
  assert.deepEqual(ids(sortBlocks(blocks, 'title')), ['Degree', 'Project 2', 'Project 10', 'Skills'])
  assert.equal(blocks[0].id, 'Project 10')
})

function populatedState() {
  return builderReducer(createInitialState(), { type: 'loadSampleData' })
}

test('section moves keep content and block order intact, with independent preset snapshots', () => {
  const initial = populatedState()
  let state = builderReducer(initial, { type: 'moveSection', section: 'project', index: 0 })
  assert.deepEqual(state.sectionOrder, ['project', 'education', 'experience', 'skills'])
  assert.equal(state.modified, true)
  assert.deepEqual(state.selectedIds, initial.selectedIds)
  assert.deepEqual(state.resumeBlocks, initial.resumeBlocks)
  assert.deepEqual(state.presets[0].sectionOrder, defaultSectionOrder)
  state = builderReducer(state, { type: 'createPreset', id: 'projects-first', name: 'Projects first', description: '' })
  const saved = structuredClone(state.presets)
  assert.notEqual(state.sectionOrder, state.presets[2].sectionOrder)
  state = builderReducer(state, { type: 'moveSection', section: 'skills', index: 0 })
  assert.deepEqual(state.presets, saved)
  state = builderReducer(state, { type: 'selectPreset', id: 'projects-first' })
  assert.equal(state.modified, false)
  assert.deepEqual(state.sectionOrder, ['project', 'education', 'experience', 'skills'])
  state = builderReducer(state, { type: 'moveSection', section: 'education', index: 0 })
  state = builderReducer(state, { type: 'updatePreset' })
  assert.equal(state.modified, false)
  assert.deepEqual(state.presets[2].sectionOrder, state.sectionOrder)
  assert.deepEqual(state.presets[0].sectionOrder, defaultSectionOrder)
})

test('empty sections retain their position, and tailoring and block movement preserve section order', () => {
  let state = createInitialState()
  state = builderReducer(state, { type: 'moveSection', section: 'skills', index: 0 })
  assert.equal(state.modified, true)
  state = builderReducer(state, { type: 'saveBlock', block: block('Skill', undefined, 'skills'), includeInResume: true })
  state = builderReducer(state, { type: 'saveBlock', block: block('Project'), includeInResume: true })
  state = builderReducer(state, { type: 'applyTailoring', ids: ['Project', 'Skill'] })
  assert.deepEqual(state.sectionOrder, ['skills', 'education', 'experience', 'project'])
  assert.deepEqual(ids(orderBySection(state.resumeBlocks, state.sectionOrder)), ['Skill', 'Project'])
  state = builderReducer(state, { type: 'placeBlock', id: 'Project', index: 0 })
  assert.deepEqual(state.sectionOrder, ['skills', 'education', 'experience', 'project'])
  assert.equal(builderReducer(state, { type: 'moveSection', section: 'skills', index: 0 }), state)
  assert.equal(builderReducer(state, { type: 'moveSection', section: 'skills', index: NaN }), state)
})

test('version 4 reload preserves draft and preset orders and recomputes changes', () => {
  const state = builderReducer(populatedState(), { type: 'moveSection', section: 'skills', index: 0 })
  const loaded = decodeWorkspace(JSON.stringify({ version: 4, state: { ...state, modified: false } }))
  assert.equal(loaded.issue, null)
  assert.deepEqual(loaded.state, state)
})

test('version 3 migration preserves content and formatting with the original section order', () => {
  const initial = populatedState()
  const { sectionOrder: _order, ...state } = initial
  const legacy = { ...state, presets: state.presets.map(({ sectionOrder: _order, ...preset }) => preset) }
  const loaded = decodeWorkspace(JSON.stringify({ version: 3, state: legacy }))
  assert.equal(loaded.issue, null)
  assert.deepEqual(loaded.state, initial)
  assert.notEqual(loaded.state.sectionOrder, loaded.state.presets[0].sectionOrder)
})

test('invalid draft or preset section orders require explicit recovery', () => {
  const state = populatedState()
  for (const sectionOrder of [undefined, [], ['skills', 'project'], ['skills', 'skills', 'experience', 'education'], ['unknown', 'project', 'experience', 'education']]) {
    assert.equal(decodeWorkspace(JSON.stringify({ version: 4, state: { ...state, sectionOrder } })).issue, 'unreadable')
    assert.equal(decodeWorkspace(JSON.stringify({ version: 4, state: { ...state, presets: [{ ...state.presets[0], sectionOrder }] } })).issue, 'unreadable')
  }
})
