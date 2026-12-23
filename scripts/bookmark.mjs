import assert from 'node:assert/strict'
if (!process.env.BOGAN_RUN) throw new Error('Use bun run test:bookmark')
const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
)
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { channel: 'chrome', args: ['--mute-audio'] } : {}
  )
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    })
    page.setDefaultTimeout(10000)
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        this.muted = true
        return play.call(this)
      }
    })
    await page.goto(process.argv[2])
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    const menu = () => page.locator('.trip summary').tap()
    const button = name => page.getByRole('button', { name, exact: true })
    await menu()
    await button('Mute').tap()
    await button('Play').tap()
    const position = page.getByLabel('Track position')
    await page.waitForFunction(
      () =>
        Number(document.querySelector('[aria-label="Track position"]').value) >
        0
    )
    await button('Pause').tap()
    await position.tap()
    await page.waitForFunction(
      () =>
        Number(document.querySelector('[aria-label="Track position"]').value) >
        10
    )
    const seconds = Number(await position.inputValue())
    await page.getByLabel('Volume control').press('ArrowLeft')
    await page.reload()
    await menu()
    await page.waitForFunction(
      sec =>
        Number(
          document.querySelector('[aria-label="Track position"]').value
        ) === sec,
      seconds
    )
    assert(await button('Unmute').isVisible())
    assert(await button('Play').isVisible())
    await page.context().setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await menu()
    assert(await button('Unmute').isVisible())
    console.log('Muted seek, reload and offline launch', seconds)
  } finally {
    await browser.close()
  }
}
