import assert from 'node:assert/strict'
import {launch,serve,mobile} from './shared.mjs'
await serve(async base => {
 for (const engine of ['chromium','webkit']) {
  const browser=await launch(engine)
  try {
    const p=await browser.newPage({...mobile,userAgent:'iPhone Mobile Safari'})
    const visits=[],copies=[]
    await p.exposeFunction('record',url=>copies.push(url))
    await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:window.record}}))
    await p.route('https://**/*',r=>{visits.push(r.request().url());return r.fulfill({body:'ok',contentType:'text/html'})})
    await p.goto(base)
    const links=p.locator('.routes a')
    assert.equal(await links.count(),15)
    for(let i=0;i<15;i++){
      const a=links.nth(i)
      const url=await a.getAttribute('href')
      if(i%5>=3) await p.locator('label[for$=android]').nth(Math.floor(i/5)).tap()
      await a.scrollIntoViewIfNeeded()
      const {x,y,width,height}=await a.boundingBox()
      await p.mouse.move(x+width/2,y+height/2)
      await p.mouse.down()
      await p.waitForTimeout(620)
      await p.mouse.up()
      assert.deepEqual(copies.splice(0),[url])
      assert.equal(visits.length,0)
      assert.equal(await p.locator('dialog[open]').count(),0)
      if(i===0) {
        await p.mouse.down()
        await p.mouse.move(x+width/2+16,y+height/2)
        await p.mouse.up()
        await p.waitForTimeout(600)
        assert.equal(copies.length,0)
        await a.focus()
        await p.keyboard.press('Enter')
      } else await a.tap()
      if(i>=5 && i%5>=3) await p.locator('[data-proceed]').tap()
      await p.waitForURL(url)
      assert.deepEqual(visits.splice(0),[url])
      assert.deepEqual(copies.splice(0),[url])
      await p.goto(base)
    }
    const w=await browser.newPage({...mobile,userAgent:'iPhone Mobile MicroMessenger/8'})
    await w.goto(base)
    await w.locator('label[for=online]').tap()
    await w.locator('#madan .online.btn').first().tap()
    const target=await w.locator('dialog .url').textContent()
    assert.equal(target,'https://madan.pages.dev/')
    await p.goto(w.url())
    await p.waitForURL(target)
    console.log(engine,'15 links + handoff OK')
  }finally{await browser.close()}
 }
})
