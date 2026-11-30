import assert from 'node:assert/strict'
import { test } from 'node:test'
import { builderReducer, createInitialState } from '../src/state/builder.js'
import { clearSavedWorkspace, loadWorkspace, saveWorkspace, WORKSPACE_STORAGE_KEY } from '../src/state/workspaceStorage.js'

test('clearing resets all content, formatting, section order, and preset selection', () => {
  let state = builderReducer(createInitialState(), { type: 'loadSampleData' })
  state = builderReducer(state, { type: 'moveSection', section: 'skills', index: 0 })
  state = builderReducer(state, { type: 'setFormatting', formatting: { ...state.formatting, font: 'lato' } })
  const previous = structuredClone(state)
  const cleared = builderReducer(state, { type: 'clearWorkspace' })
  assert.deepEqual(cleared, createInitialState())
  assert.deepEqual(state, previous)
})

test('clearing persisted data leaves unrelated storage alone and reloads as an empty workspace', (t) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const stored = new Map<string, string>([['other-app', 'keep']])
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => { stored.set(key, value) },
    removeItem: (key: string) => { stored.delete(key) },
  } } })
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  assert.equal(saveWorkspace(builderReducer(createInitialState(), { type: 'loadSampleData' })), true)
  assert.equal(clearSavedWorkspace(), true)
  assert.equal(stored.has(WORKSPACE_STORAGE_KEY), false)
  assert.equal(stored.get('other-app'), 'keep')
  assert.deepEqual(loadWorkspace(), { state: createInitialState(), issue: null })
  stored.set(WORKSPACE_STORAGE_KEY, '{invalid')
  assert.equal(clearSavedWorkspace(), true)
  assert.deepEqual(loadWorkspace(), { state: createInitialState(), issue: null })
})

test('storage access failures are reported without claiming data was cleared', (t) => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    get localStorage() { throw new Error('Storage access denied') },
  } })
  t.after(() => {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  })
  assert.equal(clearSavedWorkspace(), false)
})
