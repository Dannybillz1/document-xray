/**
 * Generates the bundled demo PDFs (public/examples/) and the negative-test
 * fixtures (test-fixtures/). Run once: npx tsx scripts/generate-pdfs.ts
 */
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  HANDBOOK_TITLE,
  HANDBOOK_SECTIONS,
  type Section,
} from './content/handbook'
import {
  WORLDCUP_TITLE,
  WORLDCUP_SUBTITLE,
  WORLDCUP_SECTIONS,
} from './content/worldcup'

const ROOT = join(import.meta.dirname, '..')
const EXAMPLES_DIR = join(ROOT, 'public', 'examples')
const FIXTURES_DIR = join(ROOT, 'test-fixtures')

const PAGE = { width: 612, height: 792, margin: 72 } as const
const FONT_SIZE = 11
const LINE_HEIGHT = 16
const TITLE_SIZE = 18
const HEADING_SIZE = 13

function wrapText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, maxWidth: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(candidate, FONT_SIZE) > maxWidth && line) {
      lines.push(line)
      line = word
    } else {
      line = candidate
    }
  }
  if (line) lines.push(line)
  return lines
}

/**
 * Multi-section document with headings and page numbers. Used for the
 * flagship demo: long enough to span many pages and produce many retrieval
 * chunks, so highlights pinpoint a passage rather than covering a whole page.
 */
async function makeSectionedPdf(
  title: string,
  sections: Section[],
  subtitle?: string,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxWidth = PAGE.width - PAGE.margin * 2

  let page = doc.addPage([PAGE.width, PAGE.height])
  let y = PAGE.height - PAGE.margin

  const newPage = () => {
    page = doc.addPage([PAGE.width, PAGE.height])
    y = PAGE.height - PAGE.margin
  }

  page.drawText(title, { x: PAGE.margin, y, size: TITLE_SIZE, font: bold })
  y -= TITLE_SIZE + 6
  if (subtitle) {
    page.drawText(subtitle, { x: PAGE.margin, y, size: 11, font })
    y -= 14
  }
  y -= 14

  for (const section of sections) {
    // Keep a heading with at least two lines of its section.
    if (y < PAGE.margin + LINE_HEIGHT * 4) newPage()
    page.drawText(section.heading, {
      x: PAGE.margin,
      y,
      size: HEADING_SIZE,
      font: bold,
    })
    y -= HEADING_SIZE + 10

    for (const paragraph of section.paragraphs) {
      for (const line of wrapText(paragraph, font, maxWidth)) {
        if (y < PAGE.margin) newPage()
        page.drawText(line, { x: PAGE.margin, y, size: FONT_SIZE, font })
        y -= LINE_HEIGHT
      }
      y -= LINE_HEIGHT * 0.5
    }
    y -= LINE_HEIGHT * 0.8
  }

  // Footer page numbers, added once the total is known.
  const pages = doc.getPages()
  pages.forEach((p, i) => {
    p.drawText(`Page ${i + 1} of ${pages.length}`, {
      x: PAGE.width - PAGE.margin - 80,
      y: PAGE.margin / 2,
      size: 9,
      font,
    })
  })

  return doc.save()
}

async function makeTextPdf(title: string, paragraphs: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  const maxWidth = PAGE.width - PAGE.margin * 2

  let page = doc.addPage([PAGE.width, PAGE.height])
  let y = PAGE.height - PAGE.margin
  page.drawText(title, { x: PAGE.margin, y, size: TITLE_SIZE, font: bold })
  y -= TITLE_SIZE + 14

  for (const paragraph of paragraphs) {
    for (const line of wrapText(paragraph, font, maxWidth)) {
      if (y < PAGE.margin) {
        page = doc.addPage([PAGE.width, PAGE.height])
        y = PAGE.height - PAGE.margin
      }
      page.drawText(line, { x: PAGE.margin, y, size: FONT_SIZE, font })
      y -= LINE_HEIGHT
    }
    y -= LINE_HEIGHT * 0.6
  }
  return doc.save()
}

const remoteWorkPolicy = [
  'Purpose. This policy establishes the guidelines under which employees of Acme Analytics Ltd may work remotely. It applies to all full-time and part-time staff whose roles have been designated remote-eligible by their department head.',
  'Eligibility. Employees become eligible for remote work after completing their three-month probationary period. Roles requiring physical presence, including laboratory technicians and facilities staff, are not remote-eligible.',
  'Working hours. Remote employees must be available during core collaboration hours of 10:00 to 15:00 in the company time zone (GMT). Outside core hours, employees may arrange their schedule flexibly provided they complete their contracted weekly hours.',
  'Equipment. The company provides each remote employee with a laptop, monitor, and a one-time home office stipend of 400 GBP. Equipment remains company property and must be returned within 14 days of employment ending.',
  'Security. Remote employees must use the company VPN for all work systems, enable full-disk encryption, and never store client data on personal devices. Public Wi-Fi may only be used with the VPN active.',
  'Expenses. Reasonable internet costs are reimbursable up to 30 GBP per month with a receipt. Co-working space memberships require prior written approval from the employee\'s line manager.',
  'Review. This policy is reviewed annually by People Operations. Exceptions may be granted only in writing by the Chief Operating Officer.',
]

const productLaunchBrief = [
  'Overview. Project Falcon is the Q3 launch of our real-time collaboration feature for the Atlas platform. The launch date is 15 September, with a private beta beginning 1 August for twenty selected customers.',
  'Goals. The primary goal is to reach 5,000 weekly active collaborators within 90 days of launch. Secondary goals are a 15 percent increase in trial-to-paid conversion and coverage in at least three industry publications.',
  'Target audience. The feature targets mid-market product teams of 10 to 50 people who currently stitch together documents, chat, and whiteboards. Early research showed these teams lose roughly four hours per week to context switching.',
  'Pricing. Real-time collaboration ships in the Pro tier at no additional cost, and in the Team tier with advanced permissions. Enterprise customers receive audit logging and session recording as add-ons priced at 8 USD per seat per month.',
  'Risks. The largest launch risk is websocket infrastructure cost at scale; the mitigation is a regional rollout starting with Europe. A secondary risk is confusion with the legacy comments feature, addressed by an in-app migration guide.',
  'Marketing plan. The launch includes a keynote demo at the Atlas annual conference, a four-part blog series, and a partnership webinar with two design-tool vendors. Paid acquisition begins two weeks after organic launch.',
  'Success review. The launch team meets weekly until 30 days post-launch, then hands ownership to the platform team. A full retrospective is due by 31 October.',
]

const researchSummary = [
  'Abstract. This summary reviews a twelve-week study on the effect of structured breaks on knowledge-worker productivity, conducted with 240 participants across three organisations between January and April.',
  'Method. Participants were randomly assigned to a control group or a structured-break group. The structured-break group took a mandated ten-minute break every ninety minutes, prompted by a desktop application. Productivity was measured through task completion rates and self-reported focus scores.',
  'Findings. The structured-break group completed 12.4 percent more tasks on average and reported a 19 percent higher focus score in afternoon sessions. The effect was strongest for participants in roles involving deep analytical work, and weakest for those in meeting-heavy coordination roles.',
  'Interestingly, benefits plateaued after week eight, suggesting habituation. Participants who personalised their break activity, such as walking or stretching rather than browsing, retained larger gains through the end of the study.',
  'Limitations. The study relied on self-selected organisations and could not fully control for seasonal workload variation. Focus scores are subjective, and the desktop prompt itself may have created a placebo effect.',
  'Conclusion. Structured breaks produce a measurable, front-loaded productivity gain for analytical roles. The authors recommend organisations pilot ninety-minute work cycles for teams doing sustained cognitive work, and pair prompts with guidance on active break choices.',
]

async function main() {
  mkdirSync(EXAMPLES_DIR, { recursive: true })
  mkdirSync(FIXTURES_DIR, { recursive: true })

  writeFileSync(
    join(EXAMPLES_DIR, 'world-cup-2026.pdf'),
    await makeSectionedPdf(WORLDCUP_TITLE, WORLDCUP_SECTIONS, WORLDCUP_SUBTITLE),
  )
  writeFileSync(
    join(EXAMPLES_DIR, 'employee-handbook.pdf'),
    await makeSectionedPdf(HANDBOOK_TITLE, HANDBOOK_SECTIONS),
  )
  writeFileSync(
    join(EXAMPLES_DIR, 'remote-work-policy.pdf'),
    await makeTextPdf('Remote Work Policy', remoteWorkPolicy),
  )
  writeFileSync(
    join(EXAMPLES_DIR, 'product-launch-brief.pdf'),
    await makeTextPdf('Product Launch Brief: Project Falcon', productLaunchBrief),
  )
  writeFileSync(
    join(EXAMPLES_DIR, 'research-summary.pdf'),
    await makeTextPdf('Research Summary: Structured Breaks Study', researchSummary),
  )

  // Fixture: 200-page PDF (over the 50-page limit).
  const big = await PDFDocument.create()
  const bigFont = await big.embedFont(StandardFonts.Helvetica)
  for (let i = 1; i <= 200; i++) {
    const page = big.addPage([PAGE.width, PAGE.height])
    page.drawText(`Page ${i} of a very long document.`, {
      x: PAGE.margin,
      y: PAGE.height / 2,
      size: 12,
      font: bigFont,
    })
  }
  writeFileSync(join(FIXTURES_DIR, '200-pages.pdf'), await big.save())

  // Fixture: "scanned" PDF — pages with a drawn image-like rectangle, no text layer.
  const scanned = await PDFDocument.create()
  for (let i = 0; i < 3; i++) {
    const page = scanned.addPage([PAGE.width, PAGE.height])
    page.drawRectangle({
      x: 40,
      y: 40,
      width: PAGE.width - 80,
      height: PAGE.height - 80,
      color: rgb(0.92, 0.9, 0.85),
    })
  }
  writeFileSync(join(FIXTURES_DIR, 'scanned.pdf'), await scanned.save())

  // Fixture: a .docx (really a ZIP header) renamed to .pdf.
  const fakeDocx = new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...new Array(128).fill(0)])
  writeFileSync(join(FIXTURES_DIR, 'renamed-docx.pdf'), fakeDocx)

  // Fixture: empty file.
  writeFileSync(join(FIXTURES_DIR, 'empty.pdf'), new Uint8Array())

  console.log('Wrote examples to', EXAMPLES_DIR, 'and fixtures to', FIXTURES_DIR)
}

main()
