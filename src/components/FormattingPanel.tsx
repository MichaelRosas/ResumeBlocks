import type { ResumeFormatting } from '../types'
import { fontChoices, fontSizes, lineSpacings, pageMargins, sameFormatting, sectionSpacings, standardFormatting } from '../formatting'
import type { useAutoFit } from '../state/useAutoFit'

export function FormattingPanel({ formatting, onChange, autoFit, canAutoFit }: {
  formatting: ResumeFormatting
  onChange: (formatting: ResumeFormatting) => void
  autoFit: ReturnType<typeof useAutoFit>
  canAutoFit: boolean
}) {
  function change<K extends keyof ResumeFormatting>(key: K, value: ResumeFormatting[K]) {
    onChange({ ...formatting, [key]: value })
  }
  return (
    <section className="tools-card formatting-panel" aria-labelledby="formatting-heading">
      <h2 id="formatting-heading">Formatting</h2>
      <div className="auto-fit-controls" aria-busy={autoFit.busy}>
        <button type="button" className="auto-fit-button" disabled={!canAutoFit || autoFit.busy} onClick={() => void autoFit.run()}>{autoFit.busy ? 'Finding the best fit…' : 'Auto-fit to one page'}</button>
        {autoFit.busy && <button type="button" className="auto-fit-undo" onClick={autoFit.cancel}>Cancel auto-fit</button>}
        <p className="auto-fit-message" role="status">{autoFit.busy ? 'Checking spacing, margins, and text size…' : autoFit.message}</p>
        {autoFit.canUndo && <button type="button" className="auto-fit-undo" onClick={autoFit.undo}>Undo auto-fit</button>}
      </div>
      <div className="formatting-fields">
        <label className="form-field">Font
          <select disabled={autoFit.busy} style={{ fontFamily: fontChoices[formatting.font].family }} value={formatting.font} onChange={(event) => change('font', event.target.value as ResumeFormatting['font'])}>
            {Object.entries(fontChoices).map(([value, option]) => <option key={value} value={value} style={{ fontFamily: option.family }}>{option.label}</option>)}
          </select>
        </label>
        <label className="form-field">Text size
          <select disabled={autoFit.busy} value={formatting.fontSize} onChange={(event) => change('fontSize', Number(event.target.value))}>
            {fontSizes.map((size) => <option key={size} value={size}>{size} pt</option>)}
          </select>
        </label>
        <label className="form-field">Line spacing
          <select disabled={autoFit.busy} value={formatting.lineSpacing} onChange={(event) => change('lineSpacing', Number(event.target.value))}>
            {lineSpacings.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="form-field">Section spacing
          <select disabled={autoFit.busy} value={formatting.sectionSpacing} onChange={(event) => change('sectionSpacing', Number(event.target.value))}>
            {sectionSpacings.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="form-field">Page margins
          <select disabled={autoFit.busy} value={formatting.pageMargin} onChange={(event) => change('pageMargin', Number(event.target.value))}>
            {pageMargins.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="form-field">Header alignment
          <select disabled={autoFit.busy} value={formatting.headerAlignment} onChange={(event) => change('headerAlignment', event.target.value as ResumeFormatting['headerAlignment'])}>
            <option value="left">Left</option><option value="center">Centered</option>
          </select>
        </label>
      </div>
      <button type="button" className="reset-formatting-button" disabled={autoFit.busy || sameFormatting(formatting, standardFormatting)} onClick={() => onChange({ ...standardFormatting })}>Reset formatting</button>
    </section>
  )
}
