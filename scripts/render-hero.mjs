import {launch} from './browser.mjs';import fs from 'node:fs/promises';
const b=await launch();try{const p=await b.newPage({viewport:{width:900,height:900}});p.on('pageerror',e=>console.error(e));await p.goto('http://127.0.0.1:4173/_render.html');await p.waitForFunction(()=>window.renderReady,{},{timeout:180000});await fs.mkdir('qa/hero',{recursive:true});
if(process.argv.includes('--noise-only')){
 for(let i=0;i<37;i++){const data=await p.evaluate(flow=>window.renderFrame('vertices',0,flow),.5+.5*i/36);await fs.writeFile(`qa/hero/noise-${String(i).padStart(3,'0')}.png`,Buffer.from(data,'base64'));if(i%12===0)console.log('noise',i)}
}else{
 for(let i=0;i<61;i++){for(const mode of (process.argv.includes('--mesh-only')?['mesh']:['vertices','mesh','texture'])){const data=await p.evaluate(({mode,t})=>window.renderFrame(mode,t),{mode,t:i/12});await fs.writeFile(`qa/hero/${mode}-${String(i).padStart(3,'0')}.png`,Buffer.from(data,'base64'))}if(i%10===0)console.log('frame',i)}
}
}finally{await b.close()}
