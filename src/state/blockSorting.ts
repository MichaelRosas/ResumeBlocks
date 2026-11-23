import type { ResumeBlock } from '../types.js'
import { blockLabels } from '../types.js'

export type BlockSort = 'date-desc' | 'date-asc' | 'category' | 'title'

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

// Dates are free-form experience dates. Rank by the end of the range;
// ongoing work comes first, and unrecognized or missing dates come last.
function dateRank(date: string | undefined): number | null {
  if (!date) return null
  if (/\b(present|current|ongoing|now)\b/i.test(date)) return Infinity
  const matches = [...date.matchAll(/(?:(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?\s+|(\d{1,2})[\/-])?\b((?:19|20|21)\d{2})(?:-(\d{2})(?!\d)(?:-\d{2})?)?/gi)]
  if (!matches.length) return null
  const end = matches[matches.length - 1]
  const month = end[1] ? months.indexOf(end[1].slice(0, 3).toLowerCase()) + 1 : Number(end[2] ?? end[4] ?? 12)
  if (month < 1 || month > 12) return null
  return Number(end[3]) * 12 + month
}

export function sortBlocks(blocks: readonly ResumeBlock[], sort: BlockSort): ResumeBlock[] {
  const title = (a: ResumeBlock, b: ResumeBlock) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base', numeric: true })
  return [...blocks].sort((a, b) => {
    if (sort === 'title') return title(a, b)
    if (sort === 'category') return blockLabels[a.type].localeCompare(blockLabels[b.type]) || title(a, b)
    const left = dateRank(a.date)
    const right = dateRank(b.date)
    if (left === null || right === null) return left === right ? title(a, b) : left === null ? 1 : -1
    if (left === right) return title(a, b)
    return (left < right ? -1 : 1) * (sort === 'date-asc' ? 1 : -1)
  })
}
