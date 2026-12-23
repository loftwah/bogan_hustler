// Real input replay for a fresh built game. No save fixtures or debug controls.
import assert from 'node:assert/strict'
if(!process.env.BOGAN_RUN)throw new Error('Use bun run test:play with the replay URL')
const { chromium, webkit } = await import(
  process.env.PLAYWRIGHT_MODULE || 'playwright'
)
const target = new URL(process.argv[2] || 'http://localhost:4173/')
assert(
  ['localhost', '127.0.0.1', 'boganhustler.deanlofts.xyz'].includes(
    target.hostname
  )
)
assert(!target.search && target.pathname === '/')
const viewports = [
  [chromium, 1366, 820],
  [webkit, 320, 568],
]
for (const [engine, width, height] of viewports) {
  const phone = engine === webkit
  const browser = await engine.launch(
    phone ? {} : { channel: 'chrome', args: ['--mute-audio'] }
  )
  try {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: phone,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(7000)
    const failures = []
    page.on('pageerror', e => failures.push(e.message))
    // Force silence even if the game asks for full volume. Keep real decoding and playback.
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        this.muted = true
        return play.call(this)
      }
    })
    const note = (...items) => console.log(JSON.stringify([width, ...items]))
    const press = async control => {
      const name =
        (await control.getAttribute('aria-label')) ||
        (await control.innerText())
      if (phone) await control.tap()
      else await control.click()
      note('input', name)
    }
    const btn = (name, scope = page) =>
      scope.getByRole('button', { name, exact: typeof name === 'string' })
    const click = (name, scope) => press(btn(name, scope))
    const key = async k => {
      await page.keyboard.press(k)
      note('key', k)
    }
    const header = page.locator('.trip-tape')
    const state = async label => {
      const text = await header.innerText()
      const run = await page.evaluate(() =>
        JSON.parse(localStorage.getItem('boganHustler'))
      )
      const {
        cash,
        debt,
        location,
        currentDay,
        adultMode,
        inventory,
        inventorySpace,
      } = run
      const units = inventory.reduce((n, item) => n + item.quantity, 0)
      const visible = await page.locator('.trip h1').innerText()
      assert.equal(visible, location)
      assert(
        text.includes(
          '$' + cash.toLocaleString('en-AU', { maximumFractionDigits: 2 })
        )
      )
      assert(text.includes(units + '/' + inventorySpace))
      note(label, {
        cash,
        debt,
        location,
        currentDay,
        adultMode,
        units,
        inventorySpace,
      })
      return {
        cash,
        debt,
        location,
        currentDay,
        adultMode,
        units,
        inventorySpace,
      }
    }
    // Fix the draws at the input boundary. The game still chooses legal outcomes.
    const draw = async n => {
      note('draw', n)
      await page.evaluate(value => {
        Math.random = () => value
      }, n)
    }
    const choices = page.locator('[data-encounter-choice]')
    const row = page.getByRole('article', { name: 'Energy Drinks' })
    const price = async () =>
      Number(
        (await row.locator('strong').first().innerText()).replace(/[$,]/g, '')
      )
    await page.goto(target.href, { waitUntil: 'domcontentloaded' })
    await row.waitFor()
    note(
      'build',
      target.origin,
      browser.version(),
      await page.locator('script[type=module]').first().getAttribute('src')
    )
    assert.deepEqual(await state('open'), {
      cash: 1000,
      debt: 0,
      location: 'Kings Cross',
      currentDay: 1,
      adultMode: false,
      units: 0,
      inventorySpace: 10,
    })
    const hit = await btn('Buy 1', row).boundingBox()
    assert(hit.y + hit.height < (await page.locator('.dock').boundingBox()).y)
    note('first order', hit)
    const opening = await price()
    note('offer', opening)
    assert(opening > 0 && opening <= 500)
    await press(row.locator('summary'))
    const quantity = row.getByRole('spinbutton')
    await quantity.fill('11')
    assert(await btn('Buy', row).isDisabled())
    assert((await row.innerText()).includes('Can buy up to'))
    assert.equal((await state('refused')).cash, 1000)
    await quantity.fill('2')
    await click('Buy', row)
    const bought = await state('bought')
    assert.equal(bought.cash, 1000 - 2 * opening)
    assert.equal(bought.units, 2)
    // Review a second affordable line without spending the remaining cash.
    const next = page.getByRole('article', { name: 'Pre-workout' })
    await click('See Pre-workout · $300', row)
    assert(await next.evaluate(el => document.activeElement === el))
    assert.equal((await state('review only')).cash, bought.cash)
    await click('Sell', row)
    assert.equal((await state('custom sale')).cash, 1000)
    await click('Buy 1', row)
    await click(/^Buy max/, row)
    assert.equal((await state('max')).units, Math.floor(1000 / opening))
    await click('Sell 1', row)
    await click('Show inventory')
    const bag = await page.locator('.bag').innerText()
    await key('i')
    await key('i')
    assert.equal(await page.locator('.bag').innerText(), bag)
    await click('Close inventory')
    await click('Map')
    await click('Got it')
    const map = await page
      .locator('.routes button > span:first-child')
      .allInnerTexts()
    assert.equal(new Set(map).size, map.length)
    assert.equal(await page.locator('.routes button:disabled').count(), 1)
    note('stops', map)
    await draw(0.97)
    await click('Redfern')
    const arrived = await state('travel')
    assert.equal(arrived.location, 'Redfern')
    assert.equal(arrived.currentDay, 2)
    assert.equal(arrived.cash, 1000 - opening)
    assert.equal(arrived.units, 1)
    await key('m')
    await click(/^In my bag/)
    const quote = await price()
    note('quote', quote)
    assert(quote > 0)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await header.waitFor()
    assert.deepEqual(await state('restored'), arrived)
    await click('Market')
    assert.equal(await price(), quote)
    await click(/^Sell all/, row)
    const sold = await state('sold')
    assert.equal(sold.cash, arrived.cash + quote)
    assert.equal(sold.units, 0)
    await click(/^Redfern/)
    await page.getByText('Heat Level').waitFor()
    await click(/^Redfern/)
    await press(page.locator('.trip summary'))
    await click('Toggle adult mode')
    assert.equal((await state('adult labels')).adultMode, true)
    assert.equal(await row.count(), 0)
    await click('Toggle adult mode')
    assert.equal((await state('family restored')).adultMode, false)
    assert.equal(await row.count(), 1)
    await click('Mute')
    await click('Play')
    const seek = page.getByLabel('Track position')
    await page.waitForFunction(
      () =>
        Number(document.querySelector('[aria-label="Track position"]').value) >
        0
    )
    await seek.focus()
    await key('ArrowRight')
    note('track seconds', await seek.inputValue())
    await click('Pause')
    await click('Next track')
    await page.getByText('Shadows in the Scrub').waitFor()
    await click('Previous track')
    await click('Shuffle Off')
    await click('Shuffle On')
    await click('Repeat Off')
    await click('Repeat On')
    await page.getByLabel('Volume control').focus()
    await key('ArrowLeft')
    await click('Unmute')
    await key('Escape')
    await click('Loan')
    await page.getByLabel('Loan amount').fill('500')
    await click('Take Loan')
    assert.equal((await state('loan')).debt, 500)
    await page.getByLabel('Repayment amount').fill('100')
    await click('Repay')
    assert.equal((await state('payment')).debt, 400)
    await click('Repay Max')
    for (const label of ['$500', '$1k', '$5k', '$10k'])
      await click('Quick ' + label)
    for (const label of ['25%', '50%', '75%', 'Max'])
      await click('Repay ' + label)
    assert.equal((await state('paid')).cash, sold.cash)
    await click('Quick $5k')
    await click('Upgrades')
    await click('Buy Op shop bum bag')
    await click('Buy BMX with one peg')
    await click('Upgrade Intel')
    const gear = await state('gear')
    assert.equal(gear.inventorySpace, 15)
    assert.equal(gear.cash, sold.cash + 5000 - 2250)
    await click('Map')
    await draw(0.97)
    await click('Wollongong')
    await click(phone ? 'Read the ticket stubs' : 'Swap the printer rolls')
    await click('Hear the appeal')
    await click(
      phone ? 'Call the ticket seller' : 'Bring the ticket stubs to the table'
    )
    await click(
      phone
        ? 'Compare the seller’s ledger with the tickets'
        : 'Draw a new ticket from the box'
    )
    const outcome = phone ? 'Draw cleared.' : 'Draw held.'
    await page.getByText(outcome).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByText(outcome).waitFor()
    note('draw result persisted', outcome)
    await draw(0.0001)
    await click(phone ? 'Kings Cross' : 'Redfern')
    await choices.first().waitFor()
    note('encounter', await choices.allInnerTexts())
    await click(/Fight/, page.locator('[role=dialog]'))
    if (phone) {
      await page
        .getByRole('alert')
        .filter({ hasText: /witnesses/ })
        .waitFor()
      await click(/Run Away/)
    } else {
      await draw(0.97)
      for (const move of [
        'Defensive',
        'Adrenaline',
        'Quick Strike',
        'Heavy Blow',
      ]) {
        const target = btn(new RegExp(move))
        await target.waitFor()
        await press(target)
      }
      for (let i = 0; i < 3; i++) {
        await page.locator('.turn button:enabled').first().waitFor()
        if (await btn('Continue').count()) break
        if (await btn(/Heavy Blow/).isEnabled()) await press(btn(/Heavy Blow/))
        else await press(btn(/Quick Strike/))
      }
      await btn('Continue').waitFor()
      await click('Continue')
    }
    await choices.first().waitFor({ state: 'hidden' })
    await state('resolved')
    if (!phone) {
      await draw(0.0001)
      await click('Kings Cross')
      await choices.first().waitFor()
      note('next encounter', await choices.allInnerTexts())
      // Outlast the previous result timeout. A stale callback must not discard this turn.
      await page.waitForTimeout(4250)
      assert(
        await choices.first().isVisible(),
        'The previous result cleared the next turn'
      )
      await press(choices.first())
    }
    await draw(0.97)
    for (let day = phone ? 4 : 5; day <= 30; day++) {
      const before = await state('day')
      assert.equal(before.currentDay, day)
      await click(before.location === 'Redfern' ? 'Kings Cross' : 'Redfern')
      if (day < 30 && (await choices.count())) await press(choices.first())
    }
    await page.getByText('Net worth').waitFor()
    note('receipt', await page.locator('article').innerText())
    await click('Play Again')
    await row.waitFor()
    assert.equal((await state('restart')).currentDay, 1)
    // Split the stop catalogue across the two engines. Start each month at
    // Kings Cross and keep the final trip free for the closing receipt.
    const stops = [...map.slice(1), map[0]].filter(
      (_, i) => i % 2 === Number(phone)
    )
    for (let i = 0; i < stops.length; i++) {
      if (i % 29 === 0) {
        if (i) {
          const last = stops[i - 1]
          await click(last === 'Redfern' ? 'Kings Cross' : 'Redfern')
          await click('Play Again')
          await row.waitFor()
        }
        await click('Map')
        await click('Got it')
        await draw(0.97)
      }
      await click(stops[i])
      if (await choices.count()) await press(choices.first())
      const visit = await state('visit')
      assert.equal(visit.location, stops[i])
      assert.equal(visit.currentDay, 2 + (i % 29))
    }
    note('visited', stops.length)
    // Fail the storage read just once. Recovery must require an explicit click.
    await page.addInitScript(() => {
      const read = Storage.prototype.getItem
      Storage.prototype.getItem = function (key) {
        if (key === 'boganHustler') {
          Storage.prototype.getItem = read
          throw new Error('Test read failed')
        }
        return read.call(this, key)
      }
    })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await click('Replace save with a new run')
    await header.waitFor()
    assert.equal((await state('recovery')).currentDay, 1)
    assert.deepEqual(failures, [])
  } finally {
    await browser.close()
  }
}
