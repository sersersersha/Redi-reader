import type { ParseResult } from '../parsers'
import { createBlank } from '../parsers'
import { now, uid } from '../lib/ids'

const WELCOME = `# Welcome to FolioShell

FolioShell is a **local-first** reader and editor. Your files stay in this browser — IndexedDB for documents, localStorage for theme and type.

> Switch themes from the command palette (\`Ctrl/Cmd+K\`). Each theme rebuilds the layout, not just the colors.

## What you can open

| Family | Examples | What you get |
| --- | --- | --- |
| Prose | .md .docx .odt .rtf | Formatted read + edit |
| Data | .csv .xlsx .json | Grid or pretty source |
| Books | .pdf .epub .fb2 | Paginated reading |
| Slides | .pptx .odp | Slide cards + notes |

## Try this

1. Open **Project_Notes_Draft.txt** in Kindle or E-Ink to see pagination.
2. Edit **Reading_Budget_Tracker.csv** in the grid.
3. Inspect **config_sample.json** in Retro Terminal.

### A tiny snippet

\`\`\`ts
export function greet(name: string) {
  return \`Hello, \${name}\`
}
\`\`\`

- Drag files anywhere onto the window
- Paste clipboard text to create a note
- Export to .txt, .md, .html, .docx, .csv, or print to PDF

Happy reading.
`

const NOTES = `The lamp on the desk made a small island of warm light, and beyond it the room kept its evening quiet. Mara opened the notebook she had been avoiding and found the last line unfinished, a sentence that had waited three days for the rest of itself.

She wrote slowly at first. The project was not late so much as undecided, and undecided work has a way of looking like rest. Outside, a tram bell sounded once and then the street returned to the soft noise of rain on parked cars.

By the second page the notes had become a map: who needed a draft, which figures were still guesses, and the one paragraph she already knew how to write. She underlined that paragraph twice. Starting there would make the rest feel like continuation rather than invention.

The kettle clicked off in the kitchen. She did not stand up. A good hour of work, she had learned, often arrived disguised as ten more minutes. The page filled. The unfinished line finally had somewhere to go.

When she paused, the notebook no longer looked like a problem. It looked like a document — ordinary, finite, and willing to be revised in the morning. She left the lamp on a little longer, not because she needed it, but because the room felt finished only while the page was still warm.

Morning would bring messages and the practical noise of other people's calendars. For now the draft belonged to the desk, the rain, and the quiet decision to keep going until the section held together. She read the last paragraph aloud, changed one verb, and closed the cover without ceremony.

On the following evening she returned to the same chair. The rain had stopped. The notes were still there, less mysterious than they had been, and the work of making them clearer felt almost pleasant. She added a heading, then another, until the draft had a spine.

This is the kind of long-form page FolioShell is built to hold: not a dashboard, not a feed, just a document that can be read as a book, edited as a manuscript, or inspected as plain text — depending on the theme you choose.
`

const CSV = `Category,Item,Budget,Spent,Remaining,Notes
Housing,Rent,1400,1400,0,Paid on the 1st
Housing,Utilities,160,142,18,Electric + water
Food,Groceries,420,388,32,Farmers market Saturday
Food,Coffee,45,51,-6,Over by a little
Transit,Pass,90,90,0,Monthly
Transit,Rideshare,40,22,18,Airport trip skipped
Learning,Books,60,48,12,Two paperbacks
Learning,Course,25,25,0,Typography workshop
Health,Pharmacy,30,12,18,Restock later
Leisure,Museum,20,20,0,Members preview
Savings,Emergency,300,300,0,Auto transfer
`

const JSON_SAMPLE = `{
  "app": "FolioShell",
  "profile": "studio",
  "editor": {
    "autosaveMs": 500,
    "wrap": true,
    "theme": "term"
  },
  "library": {
    "sort": "recent",
    "pinnedFirst": true
  },
  "export": {
    "defaults": ["md", "html", "pdf"],
    "includeMetadata": true
  }
}
`

function sample(name: string, text: string, family: ParseResult['meta']['family'], extra: Partial<ParseResult['content']> = {}): ParseResult {
  const t = now()
  const id = uid('sample')
  const ext = name.split('.').pop() || 'txt'
  return {
    meta: {
      id,
      name,
      mime: 'text/plain',
      extension: ext,
      family,
      size: text.length,
      createdAt: t,
      updatedAt: t,
      pinned: name.startsWith('Welcome'),
      encoding: 'UTF-8',
      sample: true,
      validationOk: family === 'json' ? true : undefined,
    },
    content: {
      id,
      text,
      ...extra,
    },
  }
}

export function buildSampleLibrary(): ParseResult[] {
  const csv = createBlank('csv', 'Reading_Budget_Tracker.csv')
  const rows = CSV.trim().split('\n').map((line) => line.split(','))
  csv.meta.sample = true
  csv.meta.pinned = false
  csv.content.sheets = [{ name: 'Budget', rows }]
  csv.content.text = CSV
  csv.meta.size = CSV.length

  return [
    sample('Welcome to FolioShell.md', WELCOME, 'markdown'),
    sample('Project_Notes_Draft.txt', NOTES, 'text'),
    csv,
    sample('config_sample.json', JSON_SAMPLE, 'json'),
  ]
}
