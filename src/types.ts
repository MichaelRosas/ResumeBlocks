export type BlockType = 'education' | 'experience' | 'project' | 'skills'
export const defaultSectionOrder: readonly BlockType[] = ['education', 'experience', 'project', 'skills']

export function isSectionOrder(value: unknown): value is BlockType[] {
  return Array.isArray(value) && value.length === defaultSectionOrder.length
    && new Set(value).size === value.length
    && value.every((type) => defaultSectionOrder.includes(type))
}
export type BlockContentFormat = 'bullets' | 'paragraphs'

export interface ResumeBlock {
  id: string
  type: BlockType
  title: string
  subtitle: string
  date?: string
  bullets: string[]
  excludedBulletIndices?: number[]
  contentFormat?: BlockContentFormat
}

export function isExcludedBulletIndices(value: unknown, itemCount: number): value is number[] | undefined {
  return value === undefined || (Array.isArray(value)
    && new Set(value).size === value.length
    && value.every((index) => Number.isInteger(index) && index >= 0 && index < itemCount))
}

export function getVisibleBullets(block: Pick<ResumeBlock, 'bullets' | 'excludedBulletIndices'>): string[] {
  const excluded = new Set(block.excludedBulletIndices)
  return block.bullets.filter((_, index) => !excluded.has(index))
}

export function getBlockContentFormat(block: Pick<ResumeBlock, 'type' | 'contentFormat'>): BlockContentFormat {
  return block.contentFormat ?? (block.type === 'skills' ? 'paragraphs' : 'bullets')
}

export interface ResumeProfile {
  name: string
  headline: string
  email: string
  location: string
  website: string
}

export interface ResumeFormatting {
  font: 'georgia' | 'times' | 'arial' | 'calibri' | 'cambria' | 'garamond' | 'lato'
  fontSize: number
  lineSpacing: number
  sectionSpacing: number
  pageMargin: number
  headerAlignment: 'left' | 'center'
}

export interface ResumeSnapshot {
  blocks: ResumeBlock[]
  profile: ResumeProfile
  formatting: ResumeFormatting
  sectionOrder: BlockType[]
}

export interface ResumePreset extends ResumeSnapshot {
  id: string
  name: string
  description: string
}

export const blockLabels: Record<BlockType, string> = {
  education: 'Education',
  experience: 'Experience',
  project: 'Projects',
  skills: 'Skills',
}
