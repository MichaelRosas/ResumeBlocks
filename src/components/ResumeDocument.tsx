import type { Ref } from 'react'
import type { BlockType, ResumeBlock, ResumeFormatting, ResumeProfile } from '../types'
import { blockLabels, getBlockContentFormat, getVisibleBullets } from '../types'
import { resumeStyles } from './resumeStyles'

export function ResumeHeader({ profile }: { profile: ResumeProfile }) {
  const contacts = [profile.email, profile.location, profile.website].filter(Boolean)
  if (!profile.name && !profile.headline && contacts.length === 0) return null
  return (
    <header className="resume-header">
      {profile.name && <h2>{profile.name}</h2>}
      {profile.headline && <p className="resume-headline">{profile.headline}</p>}
      {contacts.length > 0 && <p className="resume-contact">{contacts.map((contact, index) => <span key={index}>{contact}</span>)}</p>}
    </header>
  )
}

export function ResumeBlockBody({ block }: { block: ResumeBlock }) {
  const bullets = getVisibleBullets(block)
  if (!bullets.length) return null
  return getBlockContentFormat(block) === 'paragraphs'
    ? <div className={`resume-paragraphs${block.type === 'skills' ? ' resume-skills' : ''}`}>{bullets.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
    : <ul>{bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}</ul>
}

export function ResumeBlockContent({ block }: { block: ResumeBlock }) {
  return (
    <>
      <div className="resume-block-heading"><h4>{block.title}</h4>{block.date && <span>{block.date}</span>}</div>
      {block.type !== 'skills' && block.subtitle && <p className="resume-subtitle">{block.subtitle}</p>}
      <ResumeBlockBody block={block} />
    </>
  )
}

export function ResumeDocument({ profile, blocks, formatting, sectionOrder, elementRef }: {
  profile: ResumeProfile
  blocks: ResumeBlock[]
  formatting: ResumeFormatting
  sectionOrder: BlockType[]
  elementRef?: Ref<HTMLElement>
}) {
  return (
    <article ref={elementRef} className="resume-document" style={resumeStyles(formatting)} aria-label="Printable resume">
      <ResumeHeader profile={profile} />
      {sectionOrder.map((type) => {
        const sectionBlocks = blocks.filter((block) => block.type === type)
        if (!sectionBlocks.length) return null
        return <section key={type} className="resume-section">
          <h3>{blockLabels[type]}</h3>
          {sectionBlocks.map((block) => <div className="resume-block" key={block.id}><ResumeBlockContent block={block} /></div>)}
        </section>
      })}
    </article>
  )
}
