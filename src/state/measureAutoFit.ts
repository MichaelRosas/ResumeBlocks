import type { ResumeFormatting } from '../types'
import { resumeStyles } from '../components/resumeStyles'
import { findAutoFit } from './autoFit'

// Use an isolated copy of the printable document so trials never update the
// live preview, autosave intermediate settings, or appear in PDF output.
export async function measureAutoFit(source: HTMLElement, formatting: ResumeFormatting, signal: AbortSignal) {
  await source.ownerDocument.fonts.ready
  signal.throwIfAborted()
  const wrapper = source.ownerDocument.createElement('div')
  wrapper.className = 'auto-fit-measurement'
  wrapper.setAttribute('aria-hidden', 'true')
  wrapper.inert = true
  const document = source.cloneNode(true) as HTMLElement
  document.style.minHeight = '0'
  wrapper.append(document)
  source.ownerDocument.body.append(wrapper)
  let trials = 0
  try {
    return await findAutoFit(formatting, async (candidate) => {
      // Give the browser a chance to display progress and handle cancellation.
      if (trials++ % 8 === 0) await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      signal.throwIfAborted()
      for (const [property, value] of Object.entries(resumeStyles(candidate))) {
        document.style.setProperty(property, String(value))
      }
      return document.getBoundingClientRect().height
    }, signal)
  } finally {
    wrapper.remove()
  }
}
