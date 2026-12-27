import { chromium } from 'playwright'; import fs from 'fs';
const s=fs.readFileSync(new URL('icon.svg',import.meta.url),'utf8'),m=s.replace('<g id="art">','<g id="art" transform="translate(56 50) scale(.78)">'),o=new URL('icons/',import.meta.url).pathname;fs.mkdirSync(o,{recursive:true});
const b=await chromium.launch(),p=await b.newPage();
for(const [n,z,q] of [['icon-512',512,s],['icon-192',192,s],['apple-touch-icon',180,s],['favicon-48',48,s],['maskable-512',512,m],['maskable-192',192,m]]){await p.setViewportSize({width:z,height:z});await p.setContent('<style>*{margin:0}svg{display:block;width:100vw;height:100vh}</style>'+q);await p.screenshot({path:o+n+'.png'})}
await b.close();
