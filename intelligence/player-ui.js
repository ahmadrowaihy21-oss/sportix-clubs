/* SPORTIX CLUBS — player-level intelligence preview, no external provider exposed. */
(() => {
const C=window.SportixIntelligence, el=id=>document.getElementById(id);
const sample=[{id:"demo-08",name:"لاعب تجريبي 08",role:"CM"},{id:"demo-11",name:"لاعب تجريبي 11",role:"RW"}];
const demo={tenantId:"demo-club",playerIds:sample.map(p=>p.id),demoOnly:true,role:"coach",actorId:"demo-coach"};
let rows=[];
for(const [j,p] of sample.entries())for(let i=0;i<3;i++){
 const k=j*3+i, r={schemaVersion:1,tenantId:demo.tenantId,playerId:p.id,sessionId:"match-"+(i+1),recordId:"sample-"+k,source:"synthetic",quality:"estimated",sessionType:"match",date:"2026-11-"+String(10+i*7).padStart(2,"0"),metrics:{minutes:75,pass_attempts:40+j*10,pass_completed:28+i*3+j*4,shots:2+j,shots_on_target:1,dribble_attempts:5+j,dribble_completed:3+i,interceptions:4+j,distance_m:7200+200*k,max_speed_kmh:27+k/2,sprints:13+k,pressures:15+k,off_ball_runs:20+k,line_breaking_passes:5+i},evidence:{id:"demo-clip-"+k,startSec:45,endSec:62}};
 rows=C.ingest(rows,r,demo);if(i<2)rows=C.review(rows,r.recordId,demo,"approved","مراجعة افتراضية للتوضيح",r.date+"T12:00:00Z");
}
const labels=["نظرة الأداء","التحليل الفني","التحليل التكتيكي","تحليل التطور","تحليل الموهبة"];
let active=0, selected="", previous="";
function node(tag,txt,cls){const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n}
function currentPlayers(){return typeof state==="object"&&Array.isArray(state.players)?state.players:[]}
function roster(){
 const s=el("intelPlayer");const p=currentPlayers();s.replaceChildren(new Option("اختر لاعبًا مسجلًا",""),...p.map(x=>new Option(x.name,"real:"+x.id)),...sample.map(x=>new Option(x.name+" · بيانات افتراضية","demo:"+x.id)));
 if([...s.options].some(x=>x.value===previous))s.value=previous;selected=s.value;render();
}
function value(x,unit=""){return x==null?"غير متاح":String(x)+unit}
function metric(grid,label,v){const card=node("div",null,"card");card.append(node("small",label),node("div",v,"stat"));grid.append(card)}
function render(){
 const root=el("intelContent");root.replaceChildren();
 if(!selected){root.append(node("p","اختر لاعبًا من القائمة. تظهر كل نتيجة في ملف اللاعب والجلسة الصحيحة."));return}
 if(selected.startsWith("real:")){const p=currentPlayers().find(x=>x.id===selected.slice(5));if(!p)return;root.append(node("h2",p.name),node("p","لا توجد قياسات موثقة لهذا اللاعب حتى الآن. لا تُعرض أرقام افتراضية للاعبين المسجلين."));return}
 const player=sample.find(x=>x.id===selected.slice(5));if(!player)return;
 const summary=C.summarize(rows,demo,player.id,{approvedOnly:false}),r=summary.latest,m=r?.metrics||{};
 root.append(node("h2",player.name+" · "+player.role),node("p","بيانات عرض افتراضية فقط — لا تمثل لاعبًا أو مباراة حقيقية."));
 const status=node("small",r?"الجلسة: "+r.sessionId+" · "+r.date+" · "+(r.review.status==="approved"?"مراجعة تجريبية مكتملة":"بانتظار المراجعة التجريبية"):"لا توجد جلسة");
 root.append(status);const g=node("div",null,"grid");root.append(g);
 if(active===0){metric(g,"المسافة",value(m.distance_m," م"));metric(g,"أقصى سرعة",value(m.max_speed_kmh," كم/س"));metric(g,"دقة التمرير",value(C.percent(m.pass_completed,m.pass_attempts),"%"));metric(g,"الانطلاقات",value(m.sprints))}
 if(active===1){metric(g,"تمريرات ناجحة / محاولات",m.pass_completed==null||m.pass_attempts==null?"غير متاح":m.pass_completed+" / "+m.pass_attempts);metric(g,"تسديدات على المرمى",value(m.shots_on_target));metric(g,"نجاح المراوغة",value(C.percent(m.dribble_completed,m.dribble_attempts),"%"));metric(g,"اعتراضات",value(m.interceptions))}
 if(active===2){metric(g,"الضغط",value(m.pressures));metric(g,"تحركات دون كرة",value(m.off_ball_runs));metric(g,"تمريرات كاسرة للخطوط",value(m.line_breaking_passes));root.append(node("p","خريطة التمركز غير متاحة دون إحداثيات مؤهلة."))}
 if(active===3){metric(g,"الدقة الموزونة عبر الجلسات",value(summary.passing.value,"%"));metric(g,"عدد الجلسات",value(summary.sessionCount));for(const t of summary.trend){const row=node("div",null,"flow");row.append(node("b",t.date+" · "+t.sessionId),node("p",value(t.passAccuracy,"%")));root.append(row)}}
 if(active===4){metric(g,"دليل التطور",summary.sessionCount+" جلسات");metric(g,"التنبؤ بالموهبة","غير متاح");root.append(node("p","تقييم سرعة التعلم وجودة القرار والملاءمة للمركز يحتاج ملاحظات مدرب ومقارنة عادلة حسب العمر والمركز. لا يوجد تصنيف آلي للموهبة."))}
 if(r){const e=node("div",null,"card");e.append(node("h3","الدليل والمراجعة الفنية"),node("p",r.evidence.id+" · "+r.evidence.startSec+"–"+r.evidence.endSec+" ث · مرجع افتراضي وليس فيديو حقيقي"));if(r.review.status==="pending"){
 const note=node("textarea");note.placeholder="ملاحظة المراجع التجريبية";note.maxLength=1000;e.append(note);for(const d of ["approved","rejected"]){const b=node("button",d==="approved"?"اعتماد تجريبي":"رفض تجريبي");b.type="button";b.onclick=()=>{try{rows=C.review(rows,r.recordId,demo,d,note.value,new Date().toISOString());render()}catch{el("intelMsg").textContent="أدخل ملاحظة مراجعة أولًا."}};e.append(b)}
 }else e.append(node("p",r.review.note));root.append(e)}
}
const nav=el("intelTabs");labels.forEach((name,i)=>{const b=node("button",name,i===0?"active":"");b.type="button";b.onclick=()=>{active=i;[...nav.children].forEach((x,j)=>x.classList.toggle("active",j===i));render()};nav.append(b)});
el("intelPlayer").onchange=e=>{selected=previous=e.target.value;el("intelMsg").textContent="";render()};
document.getElementById("tabs").addEventListener("click",()=>{if(!el("intelligence").hidden)roster()});
roster();
})();