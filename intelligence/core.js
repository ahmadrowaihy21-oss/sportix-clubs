/* SPORTIX normalized data contract v1. Not a vendor API schema. Pure functions; server must supply trusted tenant and actor context. */
const SportixIntelligence = (function createCore(){
 const spec=Object.freeze({minutes:[1,180],pass_attempts:[0,500],pass_completed:[0,500],shots:[0,100],shots_on_target:[0,100],dribble_attempts:[0,100],dribble_completed:[0,100],interceptions:[0,100],distance_m:[0,30000],max_speed_kmh:[0,50],sprints:[0,300],pressures:[0,400],off_ball_runs:[0,400],line_breaking_passes:[0,500]});
 const counts=new Set(Object.keys(spec).filter(k=>!["minutes","distance_m","max_speed_kmh"].includes(k)));
 const fail=m=>{throw new Error(m)};
 const id=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,100}$/.test(s);
 const scope=(a,b)=>a.tenantId===b.tenantId&&a.playerId===b.playerId;
 function validate(r,ctx){
  if(!r||!ctx||!id(ctx.tenantId)||!Array.isArray(ctx.playerIds)||!id(r.tenantId)||r.tenantId!==ctx.tenantId||!id(r.playerId)||!ctx.playerIds.includes(r.playerId)||!id(r.sessionId)||!id(r.recordId))fail("Invalid identity or scope");
  if(r.schemaVersion!==1||!["synthetic","manual","provider_normalized"].includes(r.source)||!["observed","estimated","measured"].includes(r.quality))fail("Invalid source or quality");
  if(ctx.demoOnly&&r.source!=="synthetic")fail("Demo accepts synthetic data only");
  if(!ctx.demoOnly&&r.source==="synthetic")fail("Synthetic data excluded from operational records");
  if(!["match","training"].includes(r.sessionType)||typeof r.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)fail("Invalid session/date");
  if(!r.metrics||typeof r.metrics!=="object"||Array.isArray(r.metrics))fail("Invalid metrics");
  const metrics={}; for(const [k,v] of Object.entries(r.metrics)){
   if(!Object.hasOwn(spec,k))fail("Unknown metric");if(v===null){metrics[k]=null;continue}
   const [lo,hi]=spec[k];if(typeof v!=="number"||!Number.isFinite(v)||v<lo||v>hi||(counts.has(k)&&!Number.isInteger(v)))fail("Metric out of range: "+k);metrics[k]=v
  }
  for(const [a,b] of [["pass_completed","pass_attempts"],["shots_on_target","shots"],["dribble_completed","dribble_attempts"],["line_breaking_passes","pass_completed"]])if(metrics[a]!=null&&metrics[b]!=null&&metrics[a]>metrics[b])fail("Invalid numerator");
  if(!r.evidence||typeof r.evidence!=="object"||!id(r.evidence.id)||!Number.isFinite(r.evidence.startSec)||!Number.isFinite(r.evidence.endSec)||r.evidence.startSec<0||r.evidence.endSec<=r.evidence.startSec)fail("Evidence required");
  return {schemaVersion:1,tenantId:r.tenantId,playerId:r.playerId,sessionId:r.sessionId,recordId:r.recordId,source:r.source,quality:r.quality,sessionType:r.sessionType,date:r.date,metrics,evidence:{id:r.evidence.id,startSec:r.evidence.startSec,endSec:r.evidence.endSec},review:{status:"pending"}};
 }
 function ingest(records,input,ctx){
  if(!Array.isArray(records))fail("Invalid store");const r=validate(input,ctx);
  const same=records.find(x=>x.tenantId===r.tenantId&&(x.recordId===r.recordId||(x.playerId===r.playerId&&x.sessionId===r.sessionId)));
  if(same){const strip=x=>{const {review,...v}=x;return JSON.stringify({...v,metrics:Object.fromEntries(Object.entries(v.metrics).sort())})};if(strip(same)!==strip(r))fail("Conflicting duplicate");return records}
  return [...records,r];
 }
 function review(records,recordId,ctx,decision,note,at){
  if(!ctx||!["coach","reviewer"].includes(ctx.role)||!id(ctx.actorId)||!["approved","rejected"].includes(decision)||typeof note!=="string"||!note.trim()||note.length>1000||!Number.isFinite(Date.parse(at)))fail("Invalid review");
  const found=records.find(x=>x.recordId===recordId&&x.tenantId===ctx.tenantId&&ctx.playerIds.includes(x.playerId));
  if(!found||found.review.status!=="pending")fail("No pending record in scope");
  return records.map(x=>x===found?{...x,review:{status:decision,note:note.trim(),actorId:ctx.actorId,at}}:x)
 }
 const percent=(a,b)=>a==null||b==null||b===0?null:Math.round(1000*a/b)/10;
 function summarize(records,ctx,playerId,{sessionType="match",approvedOnly=true}={}){
  if(!ctx||!ctx.playerIds.includes(playerId))fail("Unknown player");
  const rows=records.filter(x=>scope(x,{tenantId:ctx.tenantId,playerId})&&x.sessionType===sessionType&&(!approvedOnly||x.review.status==="approved")&&x.review.status!=="rejected").sort((a,b)=>a.date.localeCompare(b.date)||a.sessionId.localeCompare(b.sessionId));
  function paired(a,b){let x=0,y=0,n=0;for(const r of rows){if(r.metrics[a]!=null&&r.metrics[b]!=null){x+=r.metrics[a];y+=r.metrics[b];n++}}return {value:n?percent(x,y):null,numerator:n?x:null,denominator:n?y:null,sessions:n}}
  const latest=rows.at(-1)||null;const trend=rows.map(r=>({date:r.date,sessionId:r.sessionId,passAccuracy:percent(r.metrics.pass_completed,r.metrics.pass_attempts)}));
  return {latest,sessionCount:rows.length,passing:paired("pass_completed","pass_attempts"),dribbling:paired("dribble_completed","dribble_attempts"),trend,talent:{status:"insufficient_for_prediction",basis:"Longitudinal evidence and coach assessment required"}}
 }
 return Object.freeze({validate,ingest,review,summarize,percent});
})();
if(typeof module!=="undefined") module.exports=SportixIntelligence;
if(typeof window!=="undefined") window.SportixIntelligence=SportixIntelligence;
