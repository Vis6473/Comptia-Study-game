// in-page port of harness.drive(): runs a project's scripted solution against the real app
window.mkDrive=function(projId){const ev=window.__ev;const ctx=new Proxy({},{get:(_,n)=>ev(n)});
 const labExec=ev("labExec"),labFields=ev("labFields"),labOpts=ev("labOpts"),labCtx=ev("labCtx");
 ev("labStart")("practice",[projId]);
 const L=()=>ev("LAB"),c=()=>labCtx();const log=[];
 const findCmd=(tabN,lab)=>{const cc=c(),tabs=cc.A.tabs(cc);const tab=tabs.find(t=>t.n===tabN);if(!tab)throw new Error(`no tab ${tabN}`);for(const [g,cmds] of tab.g){const m=cmds.find(x=>x.l===lab);if(m)return m;}throw new Error(`no cmd ${lab} in ${tabN}`);};
 const api={get st(){return L().st},get L(){return L()},get c(){return c()},log,ctx,
  tab(n){L().tab=n;return api;},sel(s){L().sel=s;return api;},set(fn){fn(L(),c());return api;},
  do(tabN,lab,arg){L().tab=tabN;const cmd=findCmd(tabN,lab);L().msg="";const cc=c();
   const err=cmd.need&&cmd.need(cc);if(err){log.push(`[${lab}] need: ${err}`);L().msg=err;return api;}
   if(cmd.k==="dlg"){const fs=labFields(cc,cmd.f);const vals={};fs.forEach(f=>{if(f.n)vals[f.n]=f.v;});Object.assign(vals,arg||{});labExec({l:cmd.l,run:x=>cmd.run(x,vals)});}
   else if(cmd.k==="menu"&&arg&&typeof arg==="object"&&arg.dlg){const os=labOpts(cc,cmd.o);const o=os.find(x=>x.l===arg.dlg);const fs=labFields(cc,o.dlg.f);const vals={};fs.forEach(f=>{if(f.n)vals[f.n]=f.v;});Object.assign(vals,arg.v||{});labExec({l:cmd.l,run:x=>o.dlg.run(x,vals)});}
   else if(cmd.k==="menu"){const os=labOpts(cc,cmd.o);const o=os.find(x=>x.l===arg||x.v===arg);if(!o)throw new Error(`no option ${arg}`);labExec(cmd,o.v!==undefined?o.v:o.l);}
   else labExec(cmd);
   if(L().msg)log.push(`[${lab}] ${L().msg}`);if(L().dlg){const d=L().dlg;L().dlg=null;api.pendingDlg=d;ev("labRender")();}return api;},
  dlg(vals){const d=api.pendingDlg||L().dlg;if(!d)throw new Error("no dialog");api.pendingDlg=null;L().dlg=null;const fs=labFields(c(),d.f);const v={};fs.forEach(f=>{if(f.n)v[f.n]=f.v;});Object.assign(v,vals||{});L().msg="";labExec({l:d.t,run:x=>d.run(x,v)});if(L().dlg){api.pendingDlg=L().dlg;L().dlg=null;ev("labRender")();}return api;},
  run(fn){L().msg="";labExec({l:"x",run:fn});if(L().msg)log.push("[run] "+L().msg);if(L().dlg){api.pendingDlg=L().dlg;L().dlg=null;ev("labRender")();}return api;},
  check(){const pr=ev("LAB_PROJ")[projId];return pr.tasks.map(t=>{try{return !!t.c(L().st);}catch(e){return "ERR "+e.message;}});}};
 return api;};
