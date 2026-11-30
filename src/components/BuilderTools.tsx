import { Icon } from './Icon'
import { SectionOrderPanel } from './SectionOrderPanel'
import { FormattingPanel } from './FormattingPanel'
import type { BlockType, ResumeFormatting } from '../types'
import type { useAutoFit } from '../state/useAutoFit'

interface BuilderToolsProps {
  sectionOrder: BlockType[]
  sectionCounts: Record<BlockType, number>
  onMoveSection: (type: BlockType, index: number) => void
  formatting: ResumeFormatting
  onFormattingChange: (formatting: ResumeFormatting) => void
  autoFit: ReturnType<typeof useAutoFit>
  canAutoFit: boolean
  onEditProfile: () => void
  onExport: () => void
  canExport: boolean
  onTailor: () => void
  canTailor: boolean
}

export function BuilderTools({
  sectionOrder, sectionCounts, onMoveSection, formatting, onFormattingChange,
  autoFit, canAutoFit,
  onEditProfile,
  onExport, canExport, onTailor, canTailor,
}: BuilderToolsProps) {
  return (
    <aside className="builder-tools" aria-label="Resume tools">
      <section className="tools-card"><h2>Resume tools</h2>
        <button type="button" className="edit-profile-button" onClick={onEditProfile}><Icon name="edit" size={17} /> Edit contact details</button>
        <button type="button" className="tailor-button" disabled={!canTailor} onClick={onTailor}><Icon name="sparkle" size={18} /> Tailor to a job</button>
      </section>
      <SectionOrderPanel sectionOrder={sectionOrder} counts={sectionCounts} onMove={onMoveSection} />
      <FormattingPanel formatting={formatting} onChange={onFormattingChange} autoFit={autoFit} canAutoFit={canAutoFit} />
      <section className="tools-card"><h2>Export</h2>
        <button type="button" className="export-pdf-button" disabled={!canExport} onClick={onExport}><Icon name="download" size={18} /> Export PDF</button>
      </section>
    </aside>
  )
}
