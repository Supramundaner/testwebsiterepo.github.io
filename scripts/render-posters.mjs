import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const {launch}=await import('./browser.mjs');const browser=await launch();
const page=await browser.newPage({viewport:{width:1440,height:1100},deviceScaleFactor:1});
page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await page.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});
const examples=JSON.parse(await fs.readFile('dist/assets/examples.json','utf8'));
for(const e of examples){
 await page.locator(`[data-example="${e.id}"]`).click();await page.locator('#load-model').click();
 await page.waitForFunction(()=>document.querySelector('#viewport').dataset.loaded==='true',{},{timeout:180000});
 await page.locator('#play').click();await page.locator('#timeline').fill(String(Math.round((e.frames-1)*.12)));
 const data=await page.locator('#canvas-host canvas').evaluate(c=>c.toDataURL('image/png').split(',')[1]);await fs.writeFile(`qa/${e.id}.png`,Buffer.from(data,'base64'));
 console.log(e.id,await page.evaluate(()=>window.fomoInspect()));
}
await browser.close();
