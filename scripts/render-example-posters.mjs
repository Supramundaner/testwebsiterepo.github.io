import {launch} from './browser.mjs';
import fs from 'node:fs/promises';
const browser=await launch();
try {
 const page=await browser.newPage({viewport:{width:600,height:600},reducedMotion:'reduce'});
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  document.body.innerHTML='<div id="poster" style="width:600px;height:600px;background:#192330"></div>';
  document.body.style.margin='0';
  const {MotionViewer}=await import('/viewer.js');window.posterViewer=new MotionViewer(document.querySelector('#poster'),()=>{});
 });
 const examples=JSON.parse(await fs.readFile('dist/assets/examples.json','utf8'));
 for(const example of examples){
  await page.evaluate(async e=>{
   const v=window.posterViewer;await v.load(e.model,{signal:new AbortController().signal,onProgress:()=>{},fps:e.fps});
   v.playing=false;v.seekFrame(0);v.renderer.render(v.scene,v.camera);
  },example);
  await page.locator('#poster').screenshot({path:`qa/${example.id}.png`});
  console.log('Rendered',example.id);
 }
} finally {await browser.close()}
