const {vm}=require('./harness');const G=(ctx,n)=>vm.runInContext(n,ctx);
const op=(D,ctx,k,n,v)=>D.run(c=>ctx.aOpen(c,k,n,v));
const fi=(D,ctx,t,f)=>G(ctx,'aTbl')(D.st,t).fields.findIndex(x=>x.name===f);
const Q=(D,ctx)=>G(ctx,'aObj')(D.st,D.L.docs[D.L.di].k,D.L.docs[D.L.di].n);
const save=(D,name)=>{D.do("File","Save");if(D.pendingDlg)D.dlg({n:name,name});};
module.exports={
 ac1:[(D,ctx)=>{op(D,ctx,"table","Products","Design");D.sel({fi:0});D.do("Table Design","Primary Key");save(D);},
  (D,ctx)=>{D.run(c=>ctx.aOpenRel(c));D.do("Relationship Design","Add Tables",{t:["Customers","Orders"]});D.do("Relationship Design","Edit Relationships",{a:"Customers",fa:"CustomerID",b:"Orders",fb:"CustomerID",ri:true,cu:true});},
  (D,ctx)=>{D.L.nav={k:"table",n:"Old Promotions"};D.L.navFocus=true;D.do("Home","Delete","del");if(D.pendingDlg)D.dlg({});},
  (D,ctx)=>D.run(c=>{G(ctx,'aObj')(c.st,"table","Products").hidden=true;}),
  D=>D.do("External Data","New Data Source",{dlg:"Excel",v:{file:"Suppliers.xlsx",hdr:true,name:"Suppliers",table:"Suppliers"}}),
  (D,ctx)=>{op(D,ctx,"table","Customers");D.do("Table","Table Properties",{desc:"Customer accounts in Ohio and Pennsylvania"});}],
 ac2:[(D,ctx)=>{op(D,ctx,"table","Orders");D.sel({f:"Amount",r:0});D.do("Table Fields","Validation",{dlg:"Field Validation Rule",v:{r:">0"}});D.do("Table Fields","Validation",{dlg:"Field Validation Message",v:{m:"Enter a positive amount."}});},
  D=>{D.sel({f:"Status",r:0});D.do("Table Fields","Default Value",{d:'"Open"'});},
  D=>D.do("Table Fields","Field Size",{s:20}),
  D=>{D.sel({f:"Rep",r:0});D.do("Table Fields","Name & Caption",{cap:"Sales Rep"});},
  (D,ctx)=>{op(D,ctx,"table","Customers","Design");D.sel({fi:fi(D,ctx,"Customers","Phone")});D.run(c=>ctx.labOpenDlg(ctx.aMaskDlg(c)));D.dlg({m:"Phone Number"});},
  (D,ctx)=>{op(D,ctx,"table","Orders");D.do("Home","Totals");D.run(c=>{G(ctx,'aTbl')(c.st,"Orders").totals.Amount="Sum";});}],
 ac3:[(D,ctx)=>{D.do("Create","Query Design",{t:["Customers","Orders"]});const q=Q(D,ctx);q.cols.push({f:"Company",t:"Customers"},{f:"OrderDate",t:"Orders"},{f:"Amount",t:"Orders",crit:">200",sort:"Descending"});save(D,"Big Orders");},
  (D,ctx)=>{const q=Q(D,ctx);q.cols.push({f:"Tax: [Amount]*0.07"});D.sel({qc:q.cols.length-1});D.run(c=>ctx.aSetProp(c,"c.fmt",{type:"text",value:"Currency"}));save(D);},
  (D,ctx)=>{D.do("Create","Query Design",{t:["Orders"]});const q=Q(D,ctx);q.cols.push({f:"OrderID",t:"Orders"},{f:"Rep",t:"Orders",crit:"[Which rep?]"},{f:"Amount",t:"Orders"});save(D,"Orders by Rep");},
  (D,ctx)=>{D.do("Create","Query Design",{t:["Orders"]});D.do("Query Design","Crosstab");const q=Q(D,ctx);q.cols.push({f:"Rep",t:"Orders",xt:"Row Heading"},{f:"Status",t:"Orders",xt:"Column Heading"},{f:"Amount",t:"Orders",xt:"Value",total:"Sum"});save(D,"Rep by Status");},
  (D,ctx)=>{D.do("Create","Query Design",{t:["Orders"]});D.do("Query Design","Update");const q=Q(D,ctx);q.cols.push({f:"Status",t:"Orders",upd:'"Open"',crit:'"Backorder"'});save(D,"Close Backorders");D.do("Query Design","Run");if(D.pendingDlg)D.dlg({});},
  (D,ctx)=>{op(D,ctx,"query","Big Orders","Design");const q=Q(D,ctx);q.cols.find(c=>c.f==="OrderDate").show=false;save(D);}],
 ac4:[D=>{D.L.nav={k:"table",n:"Customers"};D.do("Create","Form");},
  D=>D.do("Form Layout Design","Title",{t:"Customer Accounts"}),
  (D,ctx)=>{D.sel({ctl:D.st.forms[0].ctrls.find(k=>k.name==="Company_Label").id});D.run(c=>ctx.aSetProp(c,"k.cap",{type:"text",value:"Company name"}));},
  D=>D.do("Form Layout Design","Tab Order",{order:"CustomerID\nCompany\nState\nCity\nPhone"}),
  D=>D.do("Form Layout Design","Insert Image",{pic:"Logo.png",alt:"Contoso logo",sec:"Form Header"}),
  D=>save(D,"Customer Entry")],
 ac5:[D=>{D.L.nav={k:"table",n:"Orders"};D.do("Create","Report");},
  (D,ctx)=>D.run(c=>{const r=c.st.reports[0];r.groups.push({f:"Rep",sort:"with A on top",header:true,footer:false,by:"each value"});r.sorts.push({f:"OrderDate",sort:"from oldest to newest"});}),
  D=>D.do("Page Setup","Landscape"),
  D=>D.do("Report Layout Design","Page Numbers",{fmt:"Page N",al:"Center"}),
  D=>save(D,"Sales by Rep"),
  D=>{D.L.nav={k:"report",n:"Sales by Rep"};D.do("External Data","PDF or XPS",{});}],
};
