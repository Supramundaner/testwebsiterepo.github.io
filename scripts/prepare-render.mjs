import fs from 'node:fs/promises';import {build} from 'esbuild';
if(process.argv.includes('--clean')){for(const file of ['dist/_render.html','dist/_render.js'])await fs.rm(file,{force:true})}
else {await fs.writeFile('dist/_render.html','<html><body style="margin:0"><div id="render" style="width:900px;height:900px"></div><script type="module" src="_render.js"></script></body></html>');await build({entryPoints:['scripts/hero-render.js'],bundle:true,format:'esm',outfile:'dist/_render.js'})}
