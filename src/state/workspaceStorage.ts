import { blockLabels, defaultSectionOrder, isExcludedBulletIndices, isSectionOrder } from '../types.js'
import type { ResumeBlock, ResumePreset, ResumeProfile } from '../types.js'
import { formattingFromCompact, isFormatting } from '../formatting.js'
import { createInitialState, markPresetChanges } from './builder.js'
import type { BuilderState } from './builder.js'
import { copyBlock } from './resumeSnapshots.js'

export const WORKSPACE_STORAGE_KEY = 'resumeblocks.workspace'
const WORKSPACE_VERSION = 4

export type LoadIssue = 'unreadable' | 'unavailable'
export type SaveStatus = 'saving' | 'saved' | 'error' | 'blocked'

interface LoadedWorkspace {
  state: BuilderState
  issue: LoadIssue | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isBlock(value: unknown): value is ResumeBlock {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && typeof value.type === 'string'
    && Object.hasOwn(blockLabels, value.type)
    && isNonEmptyString(value.title)
    && typeof value.subtitle === 'string'
    && (value.date === undefined || typeof value.date === 'string')
    && (value.contentFormat === undefined || value.contentFormat === 'bullets' || value.contentFormat === 'paragraphs')
    && isStringArray(value.bullets)
    && isExcludedBulletIndices(value.excludedBulletIndices, value.bullets.length)
}

function isProfile(value: unknown): value is ResumeProfile {
  return isRecord(value)
    && typeof value.name === 'string'
    && typeof value.headline === 'string'
    && typeof value.email === 'string'
    && typeof value.location === 'string'
    && typeof value.website === 'string'
}

interface LegacyPreset {
  id: string
  name: string
  description: string
  blockIds: string[]
}

type CoreState = Pick<BuilderState, 'blocks' | 'profile' | 'selectedIds' | 'modified'> & Record<string, unknown>
type LegacyState = CoreState & { compact: boolean; presets: LegacyPreset[]; presetId: string }
type PreviousPreset = Omit<ResumePreset, 'formatting' | 'sectionOrder'> & { compact: boolean }
type PreviousState = Omit<BuilderState, 'formatting' | 'presets' | 'sectionOrder'> & { compact: boolean; presets: PreviousPreset[] }

function isLegacyPreset(value: unknown): value is LegacyPreset {
  return isRecord(value)
    && isNonEmptyString(value.id)
    && isNonEmptyString(value.name)
    && typeof value.description === 'string'
    && isStringArray(value.blockIds)
}

function isCoreState(value: unknown): value is CoreState {
  return isRecord(value)
    && Array.isArray(value.blocks) && value.blocks.every(isBlock)
    && isProfile(value.profile) && isStringArray(value.selectedIds)
    && typeof value.modified === 'boolean'
    && uniqueBlockIds(value.blocks)
    && new Set(value.selectedIds).size === value.selectedIds.length
}

function uniqueBlockIds(blocks: ResumeBlock[]): boolean {
  return new Set(blocks.map((block) => block.id)).size === blocks.length
}

function isSnapshotContent(value: unknown): value is Omit<ResumePreset, 'formatting' | 'sectionOrder'> & Record<string, unknown> {
  return isRecord(value) && isNonEmptyString(value.id) && isNonEmptyString(value.name)
    && typeof value.description === 'string' && isProfile(value.profile)
    && Array.isArray(value.blocks) && value.blocks.every(isBlock) && uniqueBlockIds(value.blocks)
}

function isPreset(value: unknown): value is ResumePreset {
  return isSnapshotContent(value) && isFormatting(value.formatting) && isSectionOrder(value.sectionOrder)
}

function isPreviousPreset(value: unknown): value is PreviousPreset {
  return isSnapshotContent(value) && typeof value.compact === 'boolean'
}

function validReferences(value: { presets: { id: string }[]; resumeBlocks: ResumeBlock[]; selectedIds: string[]; presetId: unknown }): boolean {
  const presetIds = new Set(value.presets.map((preset) => preset.id))
  const resumeIds = new Set(value.resumeBlocks.map((block) => block.id))
  return presetIds.size === value.presets.length
    && (value.presetId === null || (isNonEmptyString(value.presetId) && presetIds.has(value.presetId)))
    && resumeIds.size === value.selectedIds.length
    && value.selectedIds.every((id) => resumeIds.has(id))
}

function isWorkspace(value: unknown): value is BuilderState {
  if (!isCoreState(value)
    || !isFormatting(value.formatting)
    || !isSectionOrder(value.sectionOrder)
    || !Array.isArray(value.resumeBlocks) || !value.resumeBlocks.every(isBlock) || !uniqueBlockIds(value.resumeBlocks)
    || !Array.isArray(value.presets) || !value.presets.every(isPreset)) return false
  return validReferences({ presets: value.presets, resumeBlocks: value.resumeBlocks, selectedIds: value.selectedIds, presetId: value.presetId })
}

function isPreviousWorkspace(value: unknown): value is PreviousState {
  if (!isCoreState(value) || typeof value.compact !== 'boolean'
    || !Array.isArray(value.resumeBlocks) || !value.resumeBlocks.every(isBlock) || !uniqueBlockIds(value.resumeBlocks)
    || !Array.isArray(value.presets) || !value.presets.every(isPreviousPreset)) return false
  return validReferences({ presets: value.presets, resumeBlocks: value.resumeBlocks, selectedIds: value.selectedIds, presetId: value.presetId })
}

function isLegacyWorkspace(value: unknown): value is LegacyState {
  if (!isCoreState(value) || typeof value.compact !== 'boolean'
    || !Array.isArray(value.presets) || !value.presets.length || !value.presets.every(isLegacyPreset)
    || !isNonEmptyString(value.presetId)) return false

  const blockIds = new Set(value.blocks.map((block) => block.id))
  const presetIds = new Set(value.presets.map((preset) => preset.id))
  const validReferences = (ids: string[]) => new Set(ids).size === ids.length
    && ids.every((id) => blockIds.has(id))

  return presetIds.size === value.presets.length
    && presetIds.has(value.presetId)
    && validReferences(value.selectedIds)
    && value.presets.every((preset) => validReferences(preset.blockIds))
}

function migrateWorkspace(legacy: LegacyState): BuilderState {
  const copySelection = (ids: string[]) => ids.flatMap((id) => {
    const block = legacy.blocks.find((item) => item.id === id)
    return block ? [copyBlock(block)] : []
  })
  return markPresetChanges({
    blocks: legacy.blocks.map(copyBlock),
    resumeBlocks: copySelection(legacy.selectedIds),
    selectedIds: [...legacy.selectedIds],
    profile: { ...legacy.profile },
    formatting: formattingFromCompact(legacy.compact),
    sectionOrder: [...defaultSectionOrder],
    presetId: legacy.presetId,
    modified: legacy.modified,
    presets: legacy.presets.map(({ blockIds, ...preset }) => ({
      ...preset, blocks: copySelection(blockIds), profile: { ...legacy.profile }, formatting: formattingFromCompact(false), sectionOrder: [...defaultSectionOrder],
    })),
  })
}

function migratePreviousWorkspace(previous: PreviousState): BuilderState {
  const { compact, presets, ...state } = previous
  return markPresetChanges({
    ...state,
    formatting: formattingFromCompact(compact),
    sectionOrder: [...defaultSectionOrder],
    presets: presets.map(({ compact: presetCompact, ...preset }) => ({ ...preset, formatting: formattingFromCompact(presetCompact), sectionOrder: [...defaultSectionOrder] })),
  })
}

export function decodeWorkspace(raw: string | null): LoadedWorkspace {
  if (raw === null) return { state: createInitialState(), issue: null }
  try {
    const saved: unknown = JSON.parse(raw)
    if (isRecord(saved) && saved.version === WORKSPACE_VERSION && isWorkspace(saved.state)) {
      return { state: markPresetChanges(saved.state), issue: null }
    }
    if (isRecord(saved) && saved.version === 3 && isRecord(saved.state) && Array.isArray(saved.state.presets)) {
      const state = {
        ...saved.state, sectionOrder: [...defaultSectionOrder],
        presets: saved.state.presets.map((preset: unknown) => isRecord(preset) ? { ...preset, sectionOrder: [...defaultSectionOrder] } : preset),
      }
      if (isWorkspace(state)) return { state: markPresetChanges(state), issue: null }
    }
    if (isRecord(saved) && saved.version === 2 && isPreviousWorkspace(saved.state)) {
      return { state: migratePreviousWorkspace(saved.state), issue: null }
    }
    if (isRecord(saved) && saved.version === 1 && isLegacyWorkspace(saved.state)) {
      return { state: migrateWorkspace(saved.state), issue: null }
    }
  } catch {
    // Preserve the original saved value. Recovery requires an explicit choice.
  }
  return { state: createInitialState(), issue: 'unreadable' }
}

export function loadWorkspace(): LoadedWorkspace {
  let raw: string | null
  try {
    // Accessing localStorage itself can throw when the browser blocks storage.
    raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY)
  } catch {
    return { state: createInitialState(), issue: 'unavailable' }
  }
  return decodeWorkspace(raw)
}

export function saveWorkspace(state: BuilderState): boolean {
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify({ version: WORKSPACE_VERSION, state }))
    return true
  } catch {
    return false
  }
}

export function clearSavedWorkspace(): boolean {
  try {
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}
