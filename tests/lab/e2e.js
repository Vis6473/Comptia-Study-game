// Runs every practice-window project's solution in Chromium and checks each task grades as done.
// Usage (from the repo root): node tests/lab/e2e.js   Options: W=390 (viewport width), APPS=word,excel, ONLY=xl2, SHOTS=1
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),os=require('os');
const HERE=__dirname+'/',TMP=fs.mkdtempSync(path.join(os.tmpdir(),'lab-'))+'/';
let h=fs.readFileSync(path.join(HERE,'../../index.html'),'utf8');
h=h.replace('renderHud();route();\n})();','window.__ev=n=>eval(n);Object.defineProperty(window,"S",{get:()=>S});Object.defineProperty(window,"P",{get:()=>P});\nrenderHud();route();\n})();');
fs.writeFileSync(TMP+'t.html',h);
const sol=f=>'(()=>{const module={exports:{}};const require=()=>({vm:{runInContext:(n)=>window.__ev(n)}});'+fs.readFileSync(HERE+f,'utf8')+';return module.exports;})()';
const W=+(process.env.W||1300),shots=process.env.SHOTS;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:W,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+TMP+'t.html');await p.addScriptTag({path:HERE+'drive.js'});
 const map={word:'sol-word.js',excel:'sol-excel.js',ppt:'sol-ppt.js',outlook:'sol-outlook.js',access:'sol-access.js'};
 let bad=0;
 for(const app of (process.env.APPS||'word,excel,ppt,outlook,access').split(',')){
  await p.evaluate(src=>{window.SOL=eval(src);},sol(map[app]));
  const ids=await p.evaluate(()=>Object.keys(SOL));
  for(const id of ids){if(process.env.ONLY&&id!==process.env.ONLY)continue;
   const ex=id.replace(/\d+$/,'');await p.evaluate(ex=>{window.__ev("setExam")(ex);},ex);
   const n=await p.evaluate(id=>{window.D=mkDrive(id);return SOL[id].length;},id);
   const fresh=await p.evaluate(()=>D.check());if(fresh.some(x=>x!==false)){console.log(id,'fresh not false',fresh);bad++;}
   for(let i=0;i<n;i++){const r=await p.evaluate(([id,i])=>{try{SOL[id][i](D,D.ctx);}catch(e){return 'THROW '+e.message;}window.__ev("labRender")();return D.check();},[id,i]);
    if(typeof r==='string'||r[i]!==true){console.log(id,'task',i+1,'FAIL',JSON.stringify(r),await p.evaluate(()=>D.log.splice(0).join(' | ')));bad++;}
    await p.evaluate(()=>{window.CL=window.CL||{};document.querySelectorAll('.labx *').forEach(e=>e.classList.forEach(c=>CL[c]=1));});if(shots)await p.screenshot({path:`${TMP}s-${id}-${i+1}-${W}.png`,fullPage:true});}
   const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(ov>0){console.log(id,'page overflow',ov);}
   console.log(id,'done',JSON.stringify(await p.evaluate(()=>D.check())));}
 }
 if(shots)console.log('screenshots in',TMP);console.log('errors',errs.slice(0,5));console.log(bad?bad+' problems':'ALL OK');await b.close();})();
