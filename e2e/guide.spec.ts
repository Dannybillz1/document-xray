/**
 * First-time guide: steps visible on load, recorded example works without any
 * AI call, the way back to the visitor's own PDF works, no console errors,
 * no sideways scroll. Screenshots go to e2e/.screens for eyeballing.
 */
import { expect, test, type Page } from '@playwright/test'

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 375, height: 812 },
] as const

const noSidewaysScroll = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= window.innerWidth,
  )

for (const vp of VIEWPORTS) {
  test(`first-time guide at ${vp.width}x${vp.height}`, async ({ page }) => {
    const errors: string[] = []
    const apiCalls: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('request', (r) => {
      const url = new URL(r.url())
      if (url.pathname === '/api/ask' || url.pathname === '/api/upload-ticket') {
        apiCalls.push(url.pathname)
      }
    })

    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.goto('/')

    // 1. Steps are visible on first load, no dismissing needed.
    const steps = page.getByTestId('guide-steps')
    await expect(steps).toBeVisible()
    await expect(steps).toContainText('Drop a PDF in the box, or click it.')
    await expect(steps).toContainText('Type a question and send it.')
    await expect(steps).toContainText('See where the answer came from.')

    // The main input stays on screen without scrolling.
    const ask = page.getByLabel('Ask a question about the document')
    const box = await ask.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height)
    expect(await noSidewaysScroll(page)).toBe(true)
    await page.screenshot({ path: `e2e/.screens/${vp.name}-first-load.png` })

    // 2. The example shows a labelled, recorded result.
    await page.getByTestId('example-toggle').click()
    const example = page.getByTestId('example-result')
    await expect(example).toBeVisible()
    await expect(example).toContainText('Example')
    await expect(example).toContainText('Sources')
    await expect(page.getByTestId('example-highlight')).toBeVisible()
    expect(await noSidewaysScroll(page)).toBe(true)
    await page.screenshot({ path: `e2e/.screens/${vp.name}-example.png` })

    // 3. Back to the visitor's own input.
    await page.getByTestId('example-back').click()
    await expect(example).toHaveCount(0)
    await expect(page.getByLabel('Upload a PDF')).toBeVisible()
    await expect(page.getByTestId('example-toggle')).toHaveText(
      'Show me an example',
    )
    // The strip button also closes it.
    await page.getByTestId('example-toggle').click()
    await expect(example).toBeVisible()
    await page.getByTestId('example-toggle').click()
    await expect(example).toHaveCount(0)
    expect(await noSidewaysScroll(page)).toBe(true)

    // The example never touched the allowance.
    expect(apiCalls).toEqual([])
    expect(errors).toEqual([])
  })
}

test('a next-step nudge follows an answer (mocked API, no AI call)', async ({
  page,
}) => {
  test.setTimeout(180_000)
  await page.route('**/api/upload-ticket', (r) =>
    r.fulfill({ json: { ok: true } }),
  )
  let usedChunkId = ''
  await page.route('**/api/ask', async (r) => {
    const body = r.request().postDataJSON() as { chunks: { id: string }[] }
    usedChunkId = body.chunks[0].id
    const events = [
      { token: 'It is on the first page.' },
      { usedChunkIds: [usedChunkId], quotes: {} },
    ]
    await r.fulfill({
      contentType: 'text/event-stream',
      body: events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join(''),
    })
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: /Product Launch Brief/ }).click()
  const ask = page.getByLabel('Ask a question about the document')
  await expect(ask).toBeEnabled({ timeout: 150_000 })
  await ask.fill('What is this about?')
  await ask.press('Enter')
  await expect(page.getByTestId('next-nudge')).toContainText('Sources')
  await page.screenshot({ path: 'e2e/.screens/desktop-answer.png' })
})
