import type { BlockType, ResumeBlock, ResumeFormatting, ResumePreset, ResumeProfile, ResumeSnapshot } from '../types.js'
import { sameFormatting, standardFormatting } from '../formatting.js'
import { defaultSectionOrder, getBlockContentFormat } from '../types.js'

export function copyBlock(block: ResumeBlock): ResumeBlock {
  return { ...block, bullets: [...block.bullets], ...(block.excludedBulletIndices === undefined ? {} : { excludedBulletIndices: [...block.excludedBulletIndices] }) }
}

export function captureResume(state: {
  resumeBlocks: ResumeBlock[]
  selectedIds: string[]
  profile: ResumeProfile
  formatting: ResumeFormatting
  sectionOrder: BlockType[]
}): ResumeSnapshot {
  return {
    blocks: state.selectedIds.flatMap((id) => {
      const block = state.resumeBlocks.find((item) => item.id === id)
      return block ? [copyBlock(block)] : []
    }),
    profile: { ...state.profile },
    formatting: { ...state.formatting },
    sectionOrder: [...state.sectionOrder],
  }
}

export function hasPresetChanges(snapshot: ResumeSnapshot, preset: ResumePreset | undefined): boolean {
  const orderChanged = snapshot.sectionOrder.some((type, index) => type !== (preset?.sectionOrder ?? defaultSectionOrder)[index])
  if (!preset) return orderChanged || snapshot.blocks.length > 0 || !sameFormatting(snapshot.formatting, standardFormatting) || Object.values(snapshot.profile).some((value) => value.trim().length > 0)
  if (orderChanged) return true
  if (!sameFormatting(snapshot.formatting, preset.formatting) || snapshot.blocks.length !== preset.blocks.length) return true
  if ((Object.keys(snapshot.profile) as (keyof ResumeProfile)[]).some((key) => snapshot.profile[key] !== preset.profile[key])) return true
  return snapshot.blocks.some((block, index) => {
    const saved = preset.blocks[index]
    return block.id !== saved.id || block.type !== saved.type || block.title !== saved.title
      || block.subtitle !== saved.subtitle || block.date !== saved.date
      || getBlockContentFormat(block) !== getBlockContentFormat(saved)
      || block.bullets.length !== saved.bullets.length
      || block.bullets.some((bullet, bulletIndex) => bullet !== saved.bullets[bulletIndex]
        || !!block.excludedBulletIndices?.includes(bulletIndex) !== !!saved.excludedBulletIndices?.includes(bulletIndex))
  })
}

export function isPresetNameAvailable(presets: ResumePreset[], name: string, exceptId?: string): boolean {
  const normalized = name.trim().toLowerCase()
  return normalized.length > 0 && !presets.some((preset) => preset.id !== exceptId && preset.name.trim().toLowerCase() === normalized)
}
