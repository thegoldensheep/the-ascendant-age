import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await b.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true })
page.on('pageerror', (e) => console.log('err', e.message))
page.on('console', (e) => {
  if (e.type() === 'error') console.log(e.text())
})
await page.goto(process.env.URL || 'http://localhost:5173')
await page.waitForTimeout(2500)
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [390, 844],
  [844, 390],
  [768, 1024],
]) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(400)
  await page.screenshot({ path: '/tmp/screen' + width + '.png' })
}
await b.close()
