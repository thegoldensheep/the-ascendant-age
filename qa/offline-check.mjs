import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-webgl'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:3000/')
  await page.locator('.dock').waitFor()
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'Research', exact: true }).tap()
  await page
    .getByRole('button', { name: /Study Agriculture/ })
    .first()
    .tap()
  await page.getByRole('button', { name: 'Close', exact: true }).tap()
  await page.evaluate(() => {
    window.dispatchEvent(new Event('pagehide'))
  })
  await page.waitForTimeout(500)
  await page.context().setOffline(true)
  await page.reload()
  await page.locator('.dock').waitFor()
  await page.getByRole('button', { name: 'Research', exact: true }).tap()
  await page.getByText('1 / 192 known', { exact: false }).first().waitFor({ timeout: 3000 })
  await page.screenshot({ path: '/tmp/offline.png' })
  console.log('Offline reload and study passed', errors)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
