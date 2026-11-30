import { useState } from 'react'
import { useDroppable } from '@dnd-kit/react'
import { blockLabels } from '../types'
import type { ResumeBlock, ResumePreset } from '../types'
import { Icon } from './Icon'
import { LibraryBlockCard } from './LibraryBlockCard'
import { sortBlocks } from '../state/blockSorting'
import type { BlockSort } from '../state/blockSorting'

interface BlockLibraryProps {
  blocks: ResumeBlock[]
  selectedIds: string[]
  presets: ResumePreset[]
  activePresetId: string | null
  onToggleBlock: (id: string) => void
  onSelectPreset: (preset: ResumePreset) => void
  onCreateBlock: () => void
  onEditBlock: (block: ResumeBlock) => void
  draggingFromResume: boolean
  onManagePreset: (preset: ResumePreset) => void
  onLoadSampleData: () => void
  canLoadSampleData: boolean
  onCreatePreset: () => void
  onUpdatePreset: () => void
  onRestorePreset: () => void
  canUpdatePreset: boolean
  onClearWorkspace: () => void
}

export function BlockLibrary({
  blocks, selectedIds, presets, activePresetId, onToggleBlock, onSelectPreset,
  onCreateBlock, onEditBlock, draggingFromResume, onManagePreset,
  onLoadSampleData, canLoadSampleData, onCreatePreset, onUpdatePreset,
  onRestorePreset, canUpdatePreset, onClearWorkspace,
}: BlockLibraryProps) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<BlockSort>('date-desc')
  const { ref, isDropTarget } = useDroppable({
    id: 'block-library',
    accept: (source) => source.data.kind === 'resume-block',
    data: { kind: 'library' },
  })
  const query = search.trim().toLowerCase()
  const filteredBlocks = sortBlocks(blocks.filter((block) =>
    `${block.title} ${block.subtitle} ${blockLabels[block.type]} ${block.bullets.join(' ')}`.toLowerCase().includes(query),
  ), sort)

  return (
    <aside ref={ref} className={`library ${isDropTarget ? 'is-library-drop-target' : ''}`} aria-label="Block library and presets">
      <a className="brand" href="#main-content" aria-label="ResumeBlocks, skip to builder">
        <span className="brand-mark"><Icon name="blocks" size={23} /></span>
        <span>Resume<span className="brand-light">Blocks</span></span>
      </a>

      <div className="library-heading"><h2>Stored blocks</h2><span className="count">{blocks.length}</span></div>
      <label className="search-field"><Icon name="search" size={17} /><input type="search" aria-label="Search blocks" placeholder="Search your blocks…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <label className="block-sort">Sort blocks
        <select value={sort} onChange={(event) => setSort(event.target.value as BlockSort)}>
          <option value="date-desc">Date (newest first)</option>
          <option value="date-asc">Date (oldest first)</option>
          <option value="category">Category</option>
          <option value="title">Title (A–Z)</option>
        </select>
      </label>
      <button type="button" className="add-block-button" data-editor-fallback onClick={() => { setSearch(''); onCreateBlock() }}><Icon name="plus" size={17} /> Add new block</button>
      {draggingFromResume && <p className="library-drop-hint">Drop here to remove from the resume and keep in your library.</p>}

      <div className="block-list">
        {filteredBlocks.map((block) => {
          const included = selectedIds.includes(block.id)
          return (
            <LibraryBlockCard key={block.id} block={block} included={included} onToggle={() => onToggleBlock(block.id)} onEdit={() => onEditBlock(block)} />
          )
        })}
        {filteredBlocks.length === 0 && <p className="no-results">{blocks.length === 0 ? 'Your library is empty. Add a block to get started.' : `No blocks match “${search}”. Try a project, skill, or company.`}</p>}
      </div>
      <p className="library-hint"><Icon name="grip" size={14} /> Drag a handle to add. Click a card to toggle.</p>

      <section className="presets" aria-labelledby="presets-heading">
        <div className="library-heading"><h2 id="presets-heading">Saved presets</h2><span className="count">{presets.length}</span></div>
        <div className="preset-save-actions">
          <button type="button" className="primary-button" onClick={onCreatePreset}><Icon name="plus" size={16} /> Save as new</button>
          <button type="button" className="secondary-button" disabled={!canUpdatePreset} onClick={onUpdatePreset}>Update preset</button>
        </div>
        <p className="preset-save-help">Draft changes save automatically. Update a preset to replace its saved version.</p>
        <div className="preset-list">
          {presets.map((preset) => <div key={preset.id} className="preset-row">
            <button type="button" className={`preset ${preset.id === activePresetId ? 'is-active' : ''}`} aria-pressed={preset.id === activePresetId} onClick={() => onSelectPreset(preset)}><Icon name="file" size={20} /><span><strong>{preset.name}</strong><small>{preset.description || `${preset.blocks.length} blocks`}</small></span></button>
            <button type="button" className="manage-preset-button" aria-label={`Manage ${preset.name}`} title="Rename or delete preset" onClick={() => onManagePreset(preset)}><Icon name="edit" size={15} /></button>
          </div>)}
          {presets.length === 0 && <p className="no-results">No saved presets yet. Use Save as new to keep this resume.</p>}
        </div>
        <button className="reset-button" type="button" disabled={!canUpdatePreset} onClick={onRestorePreset}><Icon name="reset" size={15} /> Restore saved preset</button>
      </section>
      <section className="workspace-data" aria-labelledby="workspace-data-heading">
        <div className="library-heading"><h2 id="workspace-data-heading">Workspace</h2></div>
        {canLoadSampleData && <button type="button" className="sample-data-button" onClick={() => { setSearch(''); onLoadSampleData() }}><Icon name="file" size={15} /> Load sample data</button>}
        <button className="clear-workspace-button" type="button" onClick={onClearWorkspace}>Clear all data</button>
      </section>
    </aside>
  )
}
