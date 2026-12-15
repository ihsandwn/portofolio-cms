// Run with Node and Playwright Chromium. No server, credentials or network needed.
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

async function check(browser) {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  p.setDefaultTimeout(5000)
  p.on('pageerror', e => errors.push(e.message))
  p.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
  await p.goto(pathToFileURL(__dirname + '/compare.html') + '#a/home')
  const f = p.frameLocator('#preview')
  const click = selector => f.locator(selector).first().click()
  const open = async key => {
    await p.selectOption('#page', key)
    await p.frames()[1].waitForURL('**/' + key)
    await f.locator('main h1').waitFor()
  }
  const download = async () => {
    const [file] = await Promise.all([p.waitForEvent('download'), click('[data-act=save]')])
    return readFile(await file.path(), 'utf8')
  }
  for (const style of ['a','b']) {
    await p.click(`[data-design=${style}]`)
    await f.locator(`html[data-design=${style}]`).waitFor()
    for (const width of ['desktop','mobile']) {
      await p.click(`[data-width=${width}]`)
      for (const language of ['en','id']) {
        if (await f.locator('html').getAttribute('lang') !== language) await click('[data-act=lang]')
        for (const key of await p.locator('#page option').evaluateAll(items => items.map(o => o.value))) {
          await open(key)
          const fits = await f.locator('body').evaluate(async () => {
            await document.fonts.ready
            return document.documentElement.scrollWidth <= innerWidth && !document.body.innerText.includes('undefined')
          })
          assert.ok(fits, [key,style,width,language].join('/'))
        }
      }
    }
  }
  await click('[data-act=lang]')
  await open('work')
  await click('.project')
  await p.waitForURL('**/portal/mobile')
  await p.click('[data-design=a]')
  await f.locator('html[data-design=a] .case').waitFor()
  assert.equal(await p.locator('#page').inputValue(), 'portal')
  await open('photo')
  await click('[data-act=run]')
  await f.locator('#data textarea').first().fill('Lagoon & Co.')
  await p.click('[data-design=b]')
  await f.locator('html[data-design=b]').waitFor()
  assert.match(await download(), /Lagoon & Co\./)
  await open('pdf')
  await click('[data-act=run]')
  await f.locator('#receipt').fill('2028-02-28T23:45')
  assert.match(await download(), /1 Mar 2028, 23:45/)
  await click('[data-act="choose:3"]')
  assert.match(await download(), /No warranty terms found/)
  assert.equal(await f.locator('details').count(), 0)
  await open('reviews')
  await click('[data-act="choose:2"]')
  await click('[data-act=run]')
  await f.locator('#data textarea').fill('=2+2')
  const csv = await download()
  assert.match(csv, /"'=2\+2"/)
  assert.doesNotMatch(csv, /chipped/)
  await open('hr')
  await click('[data-act=run]')
  await click('.criterion input')
  const sheet = await download()
  assert.doesNotMatch(sheet, /chipped mug|score|recommended hire/i)
  assert.match(sheet, /Not shown in this résumé/)
  await click('[data-act=live]')
  await click('[data-act=access]')
  await click('[data-act=expire]')
  await click('#modal [data-act=live]')
  await click('[data-act=access]')
  await click('[data-act=close]')
  await click('[data-act=live]')
  assert.match(await f.locator('#modal').innerText(), /Monthly limit reached/)
  await p.keyboard.press('Escape')
  await click('[data-act=clear]')
  assert.ok(await f.locator('.source button').first().evaluate(el => el === document.activeElement))
  await click('.next a')
  await f.locator('.contact').waitFor()
  await open('admin')
  assert.deepEqual(await f.locator('.stats strong').allTextContents(), ['4','2','1'])
  assert.deepEqual(errors, [])
}

chromium.launch().then(async browser => {
  try { await check(browser); console.log('Prototype checks passed') }
  finally { await browser.close() }
}).catch(error => { console.error(error); process.exitCode = 1 })
