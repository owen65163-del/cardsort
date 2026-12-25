/* Pure analytics engine. All calculations use completed responses only. */
(function(root){
"use strict";
const str=(v,max=200)=>typeof v==="string"?v.trim().slice(0,max):"";
const date=v=>{if(typeof v!=="string"||!v)return "";const x=new Date(v);return Number.isFinite(x.getTime())?x.toISOString():""};
const hash=s=>{let a=2166136261,b=0;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,31)+c|0}return (a>>>0).toString(36)+"-"+(b>>>0).toString(36)};
function stableKey(r){return JSON.stringify([r.study_id,r.sort_type,r.assignments.map(a=>[a.card_id,a.card_label]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0),r.groups.filter(g=>g.predefined).map(g=>[g.id,g.name]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)])}
function normalizeResponse(raw,source=""){
  if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Expected a response object.");
  if(![1,2].includes(raw.version))throw Error("Unsupported response file version. Export a CardSort Studio JSON result.");
  const study_id=str(raw.study_id,160),study_name=str(raw.study_name,180),sort_type=str(raw.sort_type,20);
  if(!study_id||!study_name||!["open","closed","hybrid"].includes(sort_type))throw Error("Missing or invalid study details.");
  if(!Array.isArray(raw.assignments)||raw.assignments.length<1||raw.assignments.length>150)throw Error("A response must contain 1–150 completed card assignments.");
  const cards=new Set(),groups=new Map();
  const rawGroups=Array.isArray(raw.groups)?raw.groups:[];
  if(rawGroups.length>80)throw Error("Too many groups.");
  for(const g of rawGroups){
    const id=str(g?.id,160),name=str(g?.name,120);
    if(!id||!name||groups.has(id))throw Error("Invalid or duplicate group in response.");
    groups.set(id,{id,name,predefined:g.predefined===true});
  }
  const assignments=raw.assignments.map(a=>{
    const card_id=str(a?.card_id,160),card_label=str(a?.card_label,220),group_id=str(a?.group_id,160),given=str(a?.group_name,120);
    if(!card_id||!card_label||!group_id||!given)throw Error("Every card must be assigned to a named group.");
    if(cards.has(card_id))throw Error("Each card must occur only once in a response.");
    cards.add(card_id);
    if(groups.has(group_id)&&groups.get(group_id).name!==given)throw Error("A group ID has inconsistent names.");
    if(!groups.has(group_id)){if(rawGroups.length)throw Error("An assignment refers to a missing group.");groups.set(group_id,{id:group_id,name:given,predefined:false})}
    return {card_id,card_label,group_id,group_name:given}
  });
  if(groups.size>80)throw Error("Too many groups.");
  const exported_at=date(raw.exported_at),completed_at=date(raw.completed_at)||exported_at,started_at=date(raw.started_at);
  const participant=str(raw.participant,120),notes=str(raw.notes,4000);
  const duration_seconds=typeof raw.duration_seconds==="number"&&Number.isFinite(raw.duration_seconds)&&raw.duration_seconds>=0?Math.round(raw.duration_seconds):null;
  const response_id=str(raw.response_id,160)||"legacy-"+hash(JSON.stringify([study_id,participant,exported_at,assignments.map(a=>[a.card_id,a.group_id,a.group_name]).sort((a,b)=>a[0].localeCompare(b[0])),notes]));
  return {version:2,response_id,study_id,study_name,sort_type,participant,notes,started_at,completed_at,exported_at,duration_seconds,groups:[...groups.values()],assignments,synthetic:raw.synthetic===true,source:str(source||raw.source,180)};
}
function identity(r){return JSON.stringify([r.study_id,r.response_id])}
function splitDatasets(responses){
  const map=new Map();for(const r of responses){const key=stableKey(r);if(!map.has(key))map.set(key,{key,study_id:r.study_id,study_name:r.study_name,sort_type:r.sort_type,responses:[]});map.get(key).responses.push(r)}
  return [...map.values()].sort((a,b)=>a.study_name.localeCompare(b.study_name)||a.study_id.localeCompare(b.study_id)||a.key.localeCompare(b.key))
}
function categoryKey(name){return name.normalize("NFKC").trim().toLocaleLowerCase("en").replace(/\s+/g," ")}
function mean(values){return values.length?values.reduce((a,b)=>a+b,0)/values.length:null}
function median(values){if(!values.length)return null;const xs=[...values].sort((a,b)=>a-b),m=Math.floor(xs.length/2);return xs.length%2?xs[m]:(xs[m-1]+xs[m])/2}
function compute(responses){
  if(!responses.length)return null;
  const key=stableKey(responses[0]);
  if(responses.some(r=>stableKey(r)!==key))throw Error("Responses contain incompatible study definitions.");
  const cards=responses[0].assignments.map(a=>({id:a.card_id,label:a.card_label})),n=cards.length,N=responses.length;
  const idx=new Map(cards.map((c,i)=>[c.id,i]));
  const counts=Array.from({length:n},()=>new Uint32Array(n));
  const categoryMap=new Map(),categoryCounts=cards.map(()=>new Map()),groupCounts=[],durations=[];
  for(const r of responses){
    const buckets=new Map(),usedCategories=new Set();
    for(const a of r.assignments){
      const i=idx.get(a.card_id);
      if(!buckets.has(a.group_id))buckets.set(a.group_id,[]);buckets.get(a.group_id).push(i);
      const cat=categoryKey(a.group_name);
      if(!categoryMap.has(cat))categoryMap.set(cat,{key:cat,name:a.group_name,count:0,responses:0});
      categoryMap.get(cat).count++;
      categoryCounts[i].set(cat,(categoryCounts[i].get(cat)||0)+1);
      usedCategories.add(cat);
    }
    for(const cat of usedCategories)categoryMap.get(cat).responses++;
    for(const members of buckets.values())for(let i=0;i<members.length;i++){counts[members[i]][members[i]]++;for(let j=i+1;j<members.length;j++){counts[members[i]][members[j]]++;counts[members[j]][members[i]]++}}
    groupCounts.push(buckets.size);if(r.duration_seconds!==null)durations.push(r.duration_seconds);
  }
  const matrix=counts.map(row=>Array.from(row,c=>c/N));
  const pairs=[];for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)pairs.push({i,j,count:counts[i][j],similarity:matrix[i][j]});
  const pairAgreement=N>1?mean(pairs.map(p=>Math.max(p.similarity,1-p.similarity))):null;
  const strongest=[...pairs].filter(p=>p.similarity>0).sort((a,b)=>b.similarity-a.similarity||a.i-b.i||a.j-b.j);
  const disputed=[...pairs].filter(p=>p.similarity>0&&p.similarity<1).sort((a,b)=>Math.abs(a.similarity-.5)-Math.abs(b.similarity-.5)||a.i-b.i||a.j-b.j);
  const categories=[...categoryMap.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
  const categoryRows=cards.map((card,i)=>{const values=Array.from(categoryCounts[i],([key,count])=>({key,name:categoryMap.get(key).name,count}));const ranked=[...values].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));return {card,values,ranked,agreement:ranked[0].count/N}});
  const groupDistribution=[...new Set(groupCounts)].sort((a,b)=>a-b).map(k=>({groups:k,responses:groupCounts.filter(x=>x===k).length}));
  return {cards,N,n,matrix,pairs,strongest,disputed,categories,categoryRows,groupDistribution,meanGroups:mean(groupCounts),medianDuration:median(durations),durationCount:durations.length,pairAgreement,categoryAgreement:N>1?mean(categoryRows.map(x=>x.agreement)):null,tree:clusterTree(matrix)};
}
/* Card by category counts. Named categories share the same normalization as
   category agreement; unused groups and the unassigned column are retained. */
function categoryMatrix(responses,summary=compute(responses)){
  if(!summary)return null;
  const byKey=new Map();
  for(const response of responses)for(const group of response.groups){
    const key=categoryKey(group.name);
    if(!byKey.has(key))byKey.set(key,{key,name:group.name,predefined:group.predefined});
    else if(group.predefined&&!byKey.get(key).predefined)byKey.set(key,{key,name:group.name,predefined:true});
  }
  for(const group of summary.categories)if(!byKey.has(group.key))byKey.set(group.key,{key:group.key,name:group.name,predefined:false});
  const named=[...byKey.values()];
  const columns=[...named.filter(c=>c.predefined),...named.filter(c=>!c.predefined).sort((a,b)=>a.name.localeCompare(b.name)),{key:null,name:named.some(c=>c.key===categoryKey("Unsorted"))?"Unsorted (unassigned)":"Unsorted",predefined:false,unassigned:true}];
  const rows=summary.categoryRows.map(r=>({
    card:r.card,
    counts:new Map(r.values.map(v=>[v.key,v.count])),
    max:r.ranked[0]?.count||0
  }));
  return {columns,rows,N:summary.N};
}
/* Average-linkage hierarchical clustering. Distance = 1 - observed co-sort proportion. */
function clusterTree(matrix){
  let nodes=matrix.map((_,i)=>({id:i,leaves:[i],similarity:1,left:null,right:null}));let id=nodes.length;
  function similarity(a,b){let sum=0;for(const i of a.leaves)for(const j of b.leaves)sum+=matrix[i][j];return sum/(a.leaves.length*b.leaves.length)}
  while(nodes.length>1){let best=-1,ai=0,bi=1;
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){const q=similarity(nodes[i],nodes[j]);if(q>best+1e-12){best=q;ai=i;bi=j}}
    const a=nodes[ai],b=nodes[bi];const left=a.leaves[0]<=b.leaves[0]?a:b,right=left===a?b:a;
    const parent={id:id++,leaves:[...left.leaves,...right.leaves],similarity:Math.max(0,Math.min(1,best)),left,right};
    nodes=nodes.filter((_,i)=>i!==ai&&i!==bi);nodes.push(parent);nodes.sort((a,b)=>a.leaves[0]-b.leaves[0]);
  }return nodes[0]||null;
}
function cutTree(node,threshold){if(!node)return [];if(!node.left||node.similarity+1e-12>=threshold)return [node];return [...cutTree(node.left,threshold),...cutTree(node.right,threshold)]}
function within(matrix,indices){const values=[];for(let i=0;i<indices.length;i++)for(let j=i+1;j<indices.length;j++)values.push(matrix[indices[i]][indices[j]]);return mean(values)}
function syntheticResponses(){
  const labels=["Dashboard","Notifications","Account settings","Profile","Search","Browse products","Order history","Returns","Help centre","Contact support"];
  const groups=["Home","Account","Discover","Orders","Support"];
  const patterns=[[0,0,1,1,2,2,3,3,4,4],[0,1,1,1,2,2,3,3,4,4],[0,0,1,1,2,2,3,4,4,4],[0,0,1,1,2,2,3,3,4,4],[0,0,1,1,2,2,3,3,4,4],[0,1,1,1,2,2,3,3,4,4],[0,0,1,1,2,0,3,3,4,4],[0,0,1,1,2,2,3,4,4,4]];
  return patterns.map((pattern,i)=>normalizeResponse({version:2,response_id:"demo-"+(i+1),study_id:"demo-navigation-v1",study_name:"Example: Product navigation",sort_type:"hybrid",participant:"Demo "+(i+1),synthetic:true,duration_seconds:90+i*17,groups:groups.map((name,j)=>({id:"g"+j,name,predefined:true})),assignments:labels.map((label,j)=>({card_id:"c"+j,card_label:label,group_id:"g"+pattern[j],group_name:groups[pattern[j]]}))},"Synthetic example"))
}
const api={normalizeResponse,identity,stableKey,splitDatasets,compute,categoryMatrix,cutTree,within,syntheticResponses,hash};
if(typeof module!=="undefined"&&module.exports)module.exports=api;root.CardSortAnalytics=api;
})(typeof globalThis!=="undefined"?globalThis:this);
