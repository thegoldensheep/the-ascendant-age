import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
const b = process.env.WEBKIT
  ? await webkit.launch()
  : await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-webgl'] })
const page = await b.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  deviceScaleFactor: 1,
  hasTouch: true,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.setDefaultTimeout(15000)
const shot = (name) => page.screenshot({ path: '/tmp/app-' + name + '.png' })
const tap = (name) =>
  page
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .tap()
const check = async (k) => {
  await page.waitForTimeout(140)
  const info = await page.evaluate(() =>
    [...document.querySelectorAll('.sheetBody *')]
      .filter(
        (el) =>
          el.getBoundingClientRect().right > window.innerWidth + 1 &&
          el.clientWidth > 8 &&
          !el.closest('.tabs,.ix-scroll,[style*="overflow"],.ix-map') &&
          el.getBoundingClientRect().width > 20,
      )
      .map((el) => el.tagName + ' ' + el.className + ' ' + el.innerText?.slice(0, 30)),
  )
  if (info.length) console.log('overflow', k, info.slice(0, 6))
}
try {
  await page.goto(process.env.URL || 'http://localhost:5173')
  await page.locator('.dock').waitFor()
  if (process.env.WEBKIT) await page.waitForTimeout(1200)
  await tap('Pause')
  await tap('Build')
  await page.locator('.catalog button').first().tap()
  await page.touchscreen.tap(195, 281)
  await shot('place')
  await page.locator('.placing .primary').tap()
  await page.getByRole('button', { name: 'Workshop', exact: true }).waitFor()
  await tap('Workshop')
  await shot('inspect')
  await tap('Close')
  for (const label of [
    'Empire',
    'Industry',
    'Arcana',
    'Command',
    'Research',
    'Realm menu',
    'Settings',
    'Chronicle',
  ]) {
    await tap(label)
    await page.locator('.sheetBody').waitFor()
    await check(label)
    await shot(label)
    const tabs = page.locator('.tabs').first().locator('button')
    const length = await tabs.count()
    for (let i = 1; i < length; i++) {
      await tabs.nth(i).tap()
      await check(label + i)
    }
    await tap('Close')
  }
  await tap('Settings')
  await tap('Save & load')
  await tap('Save')
  await page.getByText('Chronicle saved').waitFor()
  await tap('Load')
  await tap('Confirm?')
  await page.getByText('World restored · paused').waitFor()
  await tap('World map')
  await page.waitForTimeout(200)
  await shot('world')
  await tap('Return to capital')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(200)
  await tap('Industry')
  await check('industryWide')
  await tap('Close')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(200)
  await tap('Resume')
  await page.waitForTimeout(1400)
  await tap('Change speed')
  await page.getByText('2×', { exact: true }).first().waitFor()
  console.log('Mobile play OK', errors)
  assert.equal(errors.length, 0)
} catch (e) {
  console.log('Errors:', errors)
  await shot('fail')
  throw e
} finally {
  await b.close()
}
