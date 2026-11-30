# ResumeBlocks

## Run locally

Requires Node.js 22.12+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

In the block editor, use each item's **Include in resume** checkbox to toggle
individual bullets, paragraphs, or skill lines. Save changes to update the draft.
Excluded items stay editable and are omitted from the preview, PDF, auto-fit
measurement, and tailoring suggestions. Saved presets keep their own selections.

Use **Auto-fit to one page** under Formatting to find a one-page layout without
changing your content or font. It tries tighter spacing and narrower margins
before reducing text size, stopping at 10 pt text and 0.5-inch margins. If it
cannot fit, your settings stay unchanged. **Undo auto-fit** restores the previous
formatting; further resume edits dismiss Undo. Update a preset separately to keep
the fitted version. Review the final page count when exporting to PDF.
