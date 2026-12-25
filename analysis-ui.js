"use strict";
(function(){
const A=window.CardSortAnalytics,KEY="cardsort-studio:analysis:v2",LIMIT=1000,MAX_FILE=100*1024*1024;
let responses=[],datasets=[],selectedKey=null,activeTab="overview",threshold=65,summary=null,activeDataset=null,persisted=true,filter="",page=0,importing=false;
try{const stored=JSON.parse(localStorage.getItem(KEY)||"[]");if(Array.isArray(stored)){const seen=new Set();for(const raw of stored.slice(0,LIMIT)){try{const r=A.normalizeResponse(raw);const key=A.identity(r);if(!seen.has(key)){responses.push(r);seen.add(key)}}catch{}}}}catch{persisted=false}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(responses));persisted=true;}catch{persisted=false}
  return persisted;
}
const pct=x=>x===null||!Number.isFinite(x)?"—":Math.round(x*100)+"%";
const decimal=x=>x===null?"—":x.toFixed(1);
function duration(x){if(x===null||!Number.isFinite(x))return "—";const s=Math.round(x);return s<60?s+"s":Math.floor(s/60)+"m "+(s%60)+"s"}
function dateLabel(s){if(!s)return "—";const d=new Date(s);return Number.isFinite(d.getTime())?d.toLocaleString(undefined,{year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"—"}
function panel(title,description,body,extra="",wide=false){return '<section class="analysis-panel'+(wide?" wide":"")+'"><div class="analysis-panel-heading"><div><h2>'+esc(title)+'</h2><p>'+esc(description)+'</p></div>'+extra+'</div>'+body+'</section>'}
function btn(id,name,icon="file"){return '<button type="button" class="button secondary" id="'+id+'">'+ico(icon)+' '+esc(name)+'</button>'}
function metrics(s){
  const items=[["Completed responses",s.N,"Valid completed sorts","users"],["Cards",s.n,"Unique items in the study","stack"],["Mean groups used",decimal(s.meanGroups),"Non-empty groups per response","folder"],["Pair agreement",pct(s.pairAgreement),s.N<2?"Add another response":s.n<2?"No distinct card pairs":"Mean same-or-different agreement","chart"]];
  $("metrics").innerHTML=items.map(([label,v,caption,icon])=>'<article class="metric-card"><div class="metric-label">'+ico(icon)+'<span>'+esc(label)+'</span></div><div class="metric-value">'+esc(v)+'</div><p>'+esc(caption)+'</p></article>').join("");
}
function feedback(message,errors=[]){
  const el=$("analysis-import-feedback");el.hidden=false;el.classList.toggle("error-report",errors.length>0);
  el.innerHTML='<strong>'+esc(message)+'</strong>'+(errors.length?'<ul>'+errors.slice(0,16).map(e=>'<li>'+esc(e)+'</li>').join("")+(errors.length>16?'<li>'+esc(errors.length-16)+" more issues.</li>":"")+'</ul>':"");
  announce(message+(errors.length?" "+errors.length+" import issues.":""));
}
async function importFiles(files){
  if(importing)return;
  const list=[...files];if(!list.length)return;
  importing=true;$("analysis-drop").disabled=true;feedback("Reading "+list.length+" JSON file"+(list.length===1?"":"s")+"…");
  let added=0,duplicates=0,first=null,split=0;const issues=[],seen=new Set(responses.map(A.identity)),knownStudies=new Map();
  for(const r of responses){if(!knownStudies.has(r.study_id))knownStudies.set(r.study_id,new Set());knownStudies.get(r.study_id).add(A.stableKey(r))}
  for(const file of list){
    try{
      if(file.size>MAX_FILE)throw Error("File is larger than 100 MB.");
      if(!file.name.toLowerCase().endsWith(".json")&&file.type!=="application/json")throw Error("Only JSON result files are supported.");
      const raw=JSON.parse(await file.text());
      const candidates=Array.isArray(raw)?raw:raw?.format==="cardsort-analysis"&&Array.isArray(raw.responses)?raw.responses:[raw];
      if(!candidates.length)throw Error("No responses found.");
      if(candidates.length>LIMIT)throw Error("A single file may contain at most "+LIMIT+" responses.");
      for(let i=0;i<candidates.length;i++){
        try{
          const r=A.normalizeResponse(candidates[i],file.name);
          const id=A.identity(r),key=A.stableKey(r);
          if(seen.has(id)){duplicates++;continue}
          if(responses.length>=LIMIT)throw Error("Workspace limit of "+LIMIT+" responses reached. Export and clear a dataset first.");
          if(knownStudies.has(r.study_id)&&!knownStudies.get(r.study_id).has(key))split++;
          if(!knownStudies.has(r.study_id))knownStudies.set(r.study_id,new Set());
          knownStudies.get(r.study_id).add(key);
          seen.add(id);responses.push(r);added++;if(!first)first=key;
        }catch(e){issues.push(file.name+(candidates.length>1?" · response "+(i+1):"")+": "+e.message)}
      }
    }catch(e){issues.push(file.name+": "+(e instanceof SyntaxError?"Not valid JSON.":e.message))}
  }
  if(first){selectedKey=first;activeTab="overview";page=0;filter=""}
  persist();render();
  feedback(added+" added · "+duplicates+" duplicate"+(duplicates===1?"":"s")+" skipped · "+issues.length+" invalid"+(split?" · incompatible card sets separated into datasets":"")+(persisted?"":". Local storage full or unavailable; export a backup before closing."),issues);
  importing=false;$("analysis-drop").disabled=false;$("analysis-files").value="";
}
function addLocal(raw){
  const r=A.normalizeResponse(raw,"Saved from sorting workspace"),id=A.identity(r),index=responses.findIndex(x=>A.identity(x)===id);
  if(index>=0)responses[index]=r;else{if(responses.length>=LIMIT)throw Error("Analysis workspace limit reached. Export and clear a dataset first.");responses.push(r)}
  selectedKey=A.stableKey(r);activeTab="overview";filter="";page=0;
  const ok=persist();if(activeView==="analysis")render();return {persisted:ok};
}
function render(){
  datasets=A.splitDatasets(responses);
  if(!datasets.some(d=>d.key===selectedKey))selectedKey=datasets[0]?.key||null;
  $("analysis-empty").hidden=!!selectedKey;$("analysis-data").hidden=!selectedKey;$("analysis-export").disabled=!selectedKey;
  if(!selectedKey){activeDataset=null;summary=null;return}
  const idx=datasets.findIndex(d=>d.key===selectedKey);activeDataset=datasets[idx];
  $("analysis-study").innerHTML=datasets.map((d,i)=>{
    const variants=datasets.filter(x=>x.study_id===d.study_id).length;
    const names=datasets.filter(x=>x.study_name===d.study_name).length;
    const suffix=variants>1?" · card set "+A.hash(d.key).slice(0,6):names>1?" · "+d.study_id.slice(0,8):"";
    return '<option value="'+i+'">'+esc(d.study_name+suffix)+" ("+d.responses.length+" responses)</option>"
  }).join("");
  $("analysis-study").value=String(idx);
  $("dataset-info").textContent=activeDataset.sort_type[0].toUpperCase()+activeDataset.sort_type.slice(1)+" sort · "+datasets.length+" dataset"+(datasets.length===1?"":"s")+(persisted?" · stored locally":" · session only; export backup");
  $("analysis-demo-note").hidden=!activeDataset.responses.some(r=>r.synthetic);
  summary=A.compute(activeDataset.responses);
  metrics(summary);renderTab();
}
function tabs(){
  document.querySelectorAll("[data-analysis-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.analysisTab===activeTab);if(b.dataset.analysisTab===activeTab)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")})
}
function renderTab(){
  tabs();if(!summary)return;const renderers={overview, matrix, "card-category":cardCategory, cluster, categories, responses:responsesTab};
  renderers[activeTab]();
}
function barRows(items,{label="name",value="count",total=null,suffix=""}={}){
  const max=total||Math.max(1,...items.map(x=>x[value]));
  return '<div class="bar-table">'+items.map(x=>'<div class="bar-row"><span class="bar-label">'+esc(x[label])+'</span><div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:'+Math.min(100,Math.max(0,x[value]/max*100))+'%"></div></div><span class="bar-val">'+esc(x[value]+suffix)+'</span></div>').join("")+'</div>';
}
function pairRows(pairs,s){
  return pairs.length?'<div class="pair-list">'+pairs.slice(0,6).map(p=>'<div class="pair-row"><div class="pair-label">'+esc(s.cards[p.i].label)+' <span>+ </span>'+esc(s.cards[p.j].label)+'<p class="muted-text">'+p.count+' of '+s.N+' co-sorted</p></div><span class="pair-percent">'+pct(p.similarity)+'</span></div>').join("")+'</div>':'<p class="muted-text">No matching pairs in this dataset.</p>';
}
function overview(){
  const s=summary;
  const groups=s.groupDistribution.map(x=>({name:x.groups+" group"+(x.groups===1?"":"s"),count:x.responses}));
  const common=s.categories.slice(0,8);
  const earliest=activeDataset.responses.filter(r=>r.completed_at).map(r=>r.completed_at).sort();
  $("analysis-content").innerHTML='<div class="overview-grid">'+
    panel("Most co-sorted card pairs","Cards placed together most frequently.",pairRows(s.strongest,s))+
    panel("Most disputed card pairs","Pairs closest to a 50/50 split between together and apart.",s.N<2?'<p class="muted-text">At least two responses are needed to identify disagreement.</p>':pairRows(s.disputed,s))+
    panel("Groups used per response","Distribution of non-empty groups chosen by participants.",barRows(groups,{total:s.N}))+
    panel("Most common named categories","Assignment count by exact category name, ignoring case and extra spaces.",barRows(common))+
    panel("Study summary","Data quality and interpretation.",'<div class="summary-facts"><div><strong>'+esc(duration(s.medianDuration))+'</strong><span>Median elapsed sorting time ('+s.durationCount+' timed responses)</span></div><div><strong>'+pct(s.categoryAgreement)+'</strong><span>Mean top named-category share</span></div><div><strong>'+s.categories.length+'</strong><span>Distinct category names used</span></div><div><strong>'+esc(earliest.length?dateLabel(earliest[0]):"—")+'</strong><span>Earliest completion</span></div></div><div class="method-note"><strong>How to interpret:</strong> Pair agreement averages the larger of “together” and “apart” shares over all distinct pairs. Similarity measures only “together”. Named-category agreement does not combine synonymous names. Sorting time is elapsed time, including pauses. These are exploratory descriptive statistics, not significance tests.</div>',"",true)+
    '</div>';
}
const colors=["#F2F6FC","#DCE8FA","#B8D0EF","#7CA4D9","#315F9F","#143A78"];
function heat(p){const i=Math.max(0,Math.min(5,Math.floor(p*5+.000001)));return {bg:colors[i],fg:i>=4?"#FFFFFF":"#142E53"}}
function matrix(){
  const s=summary;
  const legend='<div class="legend" aria-label="Similarity heatmap scale">'+[0,.2,.4,.6,.8,1].map(v=>'<span class="legend-sample"><span class="legend-box" style="background:'+heat(v).bg+'"></span>'+pct(v)+'</span>').join("")+'</div>';
  const header='<thead><tr><th scope="col">Card</th>'+s.cards.map(c=>'<th scope="col">'+esc(c.label)+'</th>').join("")+'</tr></thead>';
  const rows=s.cards.map((c,i)=>'<tr><th scope="row">'+esc(c.label)+'</th>'+s.cards.map((v,j)=>{if(j<i)return '<td class="matrix-omitted"><span class="sr-only">Duplicate comparison omitted</span></td>';const value=s.matrix[i][j],col=heat(value);return '<td style="--heat:'+col.bg+';--heattext:'+col.fg+'" title="'+esc(c.label+" and "+v.label+": "+Math.round(value*s.N)+" of "+s.N+" sorted together")+'">'+pct(value)+'</td>'}).join("")+'</tr>').join("");
  $("analysis-content").innerHTML=panel("Card similarity matrix","Upper-triangular heatmap showing the percentage of participants who placed each pair in the same group.",legend+'<div class="scroll-table" tabindex="0" role="region" aria-label="Scrollable upper-triangular card similarity matrix"><table class="data-table matrix-table similarity-triangle"><caption>'+s.N+' completed responses · upper triangle (duplicate lower triangle omitted)</caption>'+header+'<tbody>'+rows+'</tbody></table></div><div class="method-note">Each cell = responses placing the two cards together ÷ all completed responses. The diagonal is 100%. The lower triangle is blank because each comparison is symmetric, not because it is 0%. Category names do not affect similarity. CSV export retains the full matrix.</div>',btn("matrix-csv","Export matrix CSV"));
  $("matrix-csv").onclick=()=>csvDownload("cardsort-similarity.csv",["Card",...s.cards.map(c=>c.label)],s.cards.map((c,i)=>[c.label,...s.matrix[i].map(v=>(v*100).toFixed(2))]));
}
function cardCategory(){
  const data=A.categoryMatrix(activeDataset.responses,summary),perPage=16;
  let columnPage=0;
  const paging=data.columns.length>perPage;
  const legend='<div class="category-matrix-legend"><span class="consensus-key" aria-hidden="true">'+ico("check")+'</span><span><strong>Highest count in each row</strong> · All ties highlighted. A zero indicates no placements.</span></div>';
  $("analysis-content").innerHTML=panel("Card × Category Matrix","Each cell shows how many participants placed that card in that category. The highest count for each card is its most frequent placement.",legend+
    (paging?'<div class="category-matrix-controls"><span id="category-column-range" role="status"></span><div><button class="button secondary" id="category-prev">Previous categories</button> <button class="button secondary" id="category-next">Next categories</button></div></div>':"")+
    '<div class="scroll-table" id="card-category-scroll" tabindex="0" role="region" aria-label="Scrollable card by category count matrix"></div><div class="method-note"><strong>Counts, not percentages.</strong> All '+data.N+' completed responses are included. Predefined categories appear first, followed by participant-created categories. Names are grouped using the same normalization as Category agreement. Unsorted represents unassigned cards, and is always zero for completed responses.</div>',btn("card-category-csv","Export counts CSV"));
  function renderPage(){
    const from=columnPage*perPage,to=Math.min(data.columns.length,from+perPage),columns=data.columns.slice(from,to);
    const header='<thead><tr><th scope="col">Card</th>'+columns.map(c=>'<th scope="col">'+esc(c.name)+'</th>').join("")+'</tr></thead>';
    const rows=data.rows.map(row=>'<tr><th scope="row">'+esc(row.card.label)+'</th>'+columns.map(c=>{
      const count=c.unassigned?0:row.counts.get(c.key)||0,top=count>0&&count===row.max;
      const title=esc(row.card.label+" — "+c.name+": "+count+" of "+data.N+(top?" (highest count in row)":""));
      return '<td'+(top?' class="consensus-cell"':'')+' title="'+title+'"><span class="matrix-vote">'+count+(top?'<span class="consensus-mark" aria-hidden="true">'+ico("check")+'</span><span class="sr-only">, highest count in row</span>':"")+'</span></td>';
    }).join("")+'</tr>').join("");
    $("card-category-scroll").innerHTML='<table class="data-table matrix-table card-category-table"><caption>'+data.rows.length+' cards · '+data.N+' completed responses · '+data.columns.length+' categories including Unsorted</caption>'+header+'<tbody>'+rows+'</tbody></table>';
    if(paging){$("category-column-range").textContent="Categories "+(from+1)+"–"+to+" of "+data.columns.length;$("category-prev").disabled=columnPage===0;$("category-next").disabled=to===data.columns.length}
  }
  renderPage();
  if(paging){
    $("category-prev").onclick=()=>{if(columnPage>0){columnPage--;renderPage();$("card-category-scroll").scrollLeft=0;if($("category-prev").disabled)$("category-next").focus()}};
    $("category-next").onclick=()=>{if((columnPage+1)*perPage<data.columns.length){columnPage++;renderPage();$("card-category-scroll").scrollLeft=0;if($("category-next").disabled)$("category-prev").focus()}};
  }
  $("card-category-csv").onclick=()=>{
    const lines=[["Card",...data.columns.map(c=>c.name)].map(csvCell).join(",")];
    for(const row of data.rows)lines.push([csvCell(row.card.label),...data.columns.map(c=>String(c.unassigned?0:row.counts.get(c.key)||0))].join(","));
    download("cardsort-card-category-matrix.csv","\ufeff"+lines.join("\r\n"),"text/csv;charset=utf-8");
  };
}
function drawTree(s){
  const tree=s.tree;if(!tree)return "";
  const order=tree.leaves,ys=new Map(order.map((x,i)=>[x,42+i*28])),width=930,height=Math.max(116,56+order.length*28),x=v=>30+v*470;
  const lines=[],names=[],ticks=[],branches=[];
  for(const t of [0,.25,.5,.75,1]){ticks.push('<line x1="'+x(t)+'" y1="28" x2="'+x(t)+'" y2="'+(height-12)+'" stroke="#D4E0EF" stroke-dasharray="3 4"/><text x="'+x(t)+'" y="18" text-anchor="middle" font-size="13" fill="#3D5575">'+pct(t)+'</text>')}
  function walk(n){if(!n.left){const label=s.cards[n.leaves[0]].label,y=ys.get(n.leaves[0]);names.push('<text x="515" y="'+(y+4)+'" font-size="14" fill="#203A5A"><title>'+esc(label)+'</title>'+esc(label.length>46?label.slice(0,45)+"…":label)+'</text>');return {x:x(1),y}}
    const a=walk(n.left),b=walk(n.right),px=x(n.similarity),y=(a.y+b.y)/2;branches.push('<path d="M'+a.x+' '+a.y+'H'+px+'V'+b.y+'H'+b.x+'" fill="none" stroke="#2255A4" stroke-width="2" stroke-linejoin="round"><title>Merge similarity '+pct(n.similarity)+'</title></path>');return {x:px,y}}
  walk(tree);
  lines.push('<line x1="'+x(threshold/100)+'" y1="28" x2="'+x(threshold/100)+'" y2="'+(height-12)+'" stroke="#98621B" stroke-width="2" stroke-dasharray="6 4"><title>Current cluster cut at '+threshold+'%</title></line>');
  return '<svg class="dendrogram" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="Average-linkage dendrogram. Similarity increases from 0 to 100 percent. An equivalent list of clusters is next to the chart."><rect width="'+width+'" height="'+height+'" fill="#FAFCFF"/>'+ticks.join("")+branches.join("")+lines.join("")+names.join("")+'</svg>';
}
function renderClusters(){
  const s=summary,clusters=A.cutTree(s.tree,threshold/100);
  $("threshold-value").textContent=threshold+"%";
  $("cluster-chart").innerHTML=drawTree(s);
  $("cluster-count").textContent=clusters.length+" "+(clusters.length===1?"cluster":"clusters");
  $("cluster-list").innerHTML=clusters.map((node,i)=>'<article class="cluster-item"><h3>Cluster '+(i+1)+' · '+node.leaves.length+' '+(node.leaves.length===1?"card":"cards")+(node.leaves.length>1?' · '+pct(A.within(s.matrix,node.leaves))+' mean similarity':'')+'</h3><ul>'+node.leaves.map(j=>'<li>'+esc(s.cards[j].label)+'</li>').join("")+'</ul></article>').join("");
}
function cluster(){
  $("analysis-content").innerHTML=panel("Hierarchical cluster analysis","Explore relationships between cards using average-linkage clustering on the similarity matrix.",'<div class="cluster-controls"><label for="cluster-threshold">Merge similarity threshold</label><input type="range" min="0" max="100" step="5" value="'+threshold+'" id="cluster-threshold"><output id="threshold-value" class="threshold-value" for="cluster-threshold">'+threshold+'%</output><strong id="cluster-count"></strong></div><div class="cluster-grid"><div id="cluster-chart" class="chart-scroll" tabindex="0" role="region" aria-label="Scrollable dendrogram"></div><div id="cluster-list" class="cluster-list" tabindex="0" role="region" aria-label="Clusters at the selected threshold"></div></div><div class="method-note">Distance = 1 − card similarity. Average linkage merges the two clusters with the highest mean pairwise similarity. A higher threshold yields more, smaller clusters. Cluster membership is exploratory, not a validated navigation structure.</div>',btn("cluster-csv","Export clusters CSV"));
  renderClusters();
  $("cluster-threshold").oninput=e=>{threshold=Number(e.target.value);renderClusters()};
  $("cluster-csv").onclick=()=>csvDownload("cardsort-clusters.csv",["threshold_percent","cluster","card_id","card_label","mean_within_cluster_similarity_percent"],A.cutTree(summary.tree,threshold/100).flatMap((node,i)=>node.leaves.map(j=>[threshold,i+1,summary.cards[j].id,summary.cards[j].label,node.leaves.length>1?(A.within(summary.matrix,node.leaves)*100).toFixed(2):""])));
}
function categories(){
  const s=summary,ranked=[...s.categoryRows].sort((a,b)=>a.agreement-b.agreement||a.card.label.localeCompare(b.card.label));
  const rows=ranked.map(r=>{
    const top=r.ranked[0],ties=r.ranked.filter(x=>x.count===top.count);
    return '<tr><th scope="row">'+esc(r.card.label)+'</th><td>'+esc(top.name)+(ties.length>1?' <span class="category-fraction">Tie with '+esc(ties.length-1)+' other</span>':"")+'</td><td><strong>'+pct(r.agreement)+'</strong><span class="category-fraction">'+top.count+' of '+s.N+'</span><div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:'+r.agreement*100+'%"></div></div></td><td>'+r.ranked.length+'</td><td><details><summary>View votes</summary><ul class="vote-list">'+r.ranked.map(c=>'<li>'+esc(c.name)+' — '+c.count+' ('+pct(c.count/s.N)+')</li>').join("")+'</ul></details></td></tr>';
  }).join("");
  $("analysis-content").innerHTML=panel("Named-category agreement","Cards with the lowest top-category share are shown first.",'<div class="scroll-table" tabindex="0" role="region" aria-label="Scrollable category agreement table"><table class="data-table category-table"><caption>'+s.N+' completed responses · '+s.categories.length+' named categories</caption><thead><tr><th scope="col">Card</th><th scope="col">Top category</th><th scope="col">Agreement</th><th scope="col">Categories used</th><th scope="col">All category votes</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="method-note">Category names are grouped by exact text after Unicode normalisation, case-folding and whitespace cleanup. Different labels with the same meaning are kept separate. Unlisted category votes count as zero. For open sorts, the similarity matrix is generally the more useful grouping view.</div>',btn("category-csv","Export category CSV"));
  $("category-csv").onclick=()=>csvDownload("cardsort-category-agreement.csv",["card_id","card_label","category","votes","percent_of_responses"],s.categoryRows.flatMap(r=>r.values.map(v=>[r.card.id,r.card.label,v.name,v.count,(100*v.count/s.N).toFixed(2)])));
}
function responsesTab(){
  $("analysis-content").innerHTML=panel("Participant responses","Inspect, remove or export the raw responses used in this dataset.",'<div class="response-table-toolbar"><div><label for="response-filter">Search responses</label><input class="table-search" id="response-filter" value="'+esc(filter)+'" placeholder="Participant, file, notes"></div><span id="response-page-status" class="muted-text"></span></div><div id="response-table"></div><div class="pagination"><button class="button secondary" id="previous-page">Previous</button><button class="button secondary" id="next-page">Next</button></div>',btn("raw-csv","Export assignments CSV"));
  $("response-filter").oninput=e=>{filter=e.target.value;page=0;renderResponses()};
  $("previous-page").onclick=()=>{page--;renderResponses()};
  $("next-page").onclick=()=>{page++;renderResponses()};
  $("raw-csv").onclick=()=>{const header=["study_id","study_name","response_id","participant","card_id","card_label","group_id","group_name","completed_at","duration_seconds","notes","synthetic"];csvDownload("cardsort-assignments.csv",header,activeDataset.responses.flatMap(r=>r.assignments.map(a=>[r.study_id,r.study_name,r.response_id,r.participant,a.card_id,a.card_label,a.group_id,a.group_name,r.completed_at,r.duration_seconds,r.notes,r.synthetic])))};
  renderResponses();
}
function renderResponses(){
  const search=filter.trim().toLowerCase(),rows=activeDataset.responses.filter(r=>!search||[r.participant,r.source,r.notes,r.response_id].some(x=>x.toLowerCase().includes(search))).sort((a,b)=>b.completed_at.localeCompare(a.completed_at));
  const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.max(0,Math.min(page,pages-1));const current=rows.slice(page*25,page*25+25);
  $("response-page-status").textContent=rows.length?"Showing "+(page*25+1)+"–"+Math.min(rows.length,page*25+25)+" of "+rows.length+" responses":"No responses match this search.";
  $("previous-page").disabled=page===0;$("next-page").disabled=page>=pages-1;
  $("response-table").innerHTML='<div class="scroll-table" tabindex="0" role="region" aria-label="Scrollable participant responses"><table class="data-table responses"><thead><tr><th scope="col">Participant</th><th scope="col">Response ID</th><th scope="col">Completed</th><th scope="col">Groups</th><th scope="col">Elapsed</th><th scope="col">Source</th><th scope="col">Notes</th><th scope="col">Actions</th></tr></thead><tbody>'+(current.length?current.map((r,i)=>'<tr><th scope="row">'+esc(r.participant||"Anonymous")+'</th><td title="'+esc(r.response_id)+'">'+esc(r.response_id.slice(0,12))+'</td><td>'+esc(dateLabel(r.completed_at))+'</td><td>'+new Set(r.assignments.map(a=>a.group_id)).size+'</td><td>'+esc(duration(r.duration_seconds))+'</td><td>'+esc(r.source||"Imported response")+'</td><td>'+esc(r.notes||"—")+'</td><td><div class="response-actions"><button class="icon-btn" data-download-response="'+i+'" aria-label="Download response for '+esc(r.participant||r.response_id)+'">'+ico("file")+'</button><button class="icon-btn" data-remove-response="'+i+'" aria-label="Remove response for '+esc(r.participant||r.response_id)+'">'+ico("trash")+'</button></div></td></tr>').join(""):'<tr><td colspan="8">No responses to display.</td></tr>')+'</tbody></table></div>';
  $("response-table").querySelectorAll("[data-download-response]").forEach(b=>b.onclick=()=>{const r=current[Number(b.dataset.downloadResponse)];download(responseFileName(r)+".json",JSON.stringify(r,null,2),"application/json;charset=utf-8")});
  $("response-table").querySelectorAll("[data-remove-response]").forEach(b=>b.onclick=()=>{const r=current[Number(b.dataset.removeResponse)];showDialog("Remove response?",'<p>Remove the response from '+esc(r.participant||"this participant")+'? The analysis will be recalculated. Export the result first if you need a backup.</p><div class="dialog-action"><button class="button secondary" data-close>Cancel</button><button class="button primary" id="confirm-remove-response">Remove response</button></div>',b);$("confirm-remove-response").onclick=()=>{responses=responses.filter(x=>A.identity(x)!==A.identity(r));persist();closeDialog(false);render();const target=$("response-filter")||$("analysis-drop");target.focus();announce("Response removed.");}});
}
function exportAnalysis(){
  if(!activeDataset||!summary)return;const s=summary;
  const categoryMatrix=A.categoryMatrix(activeDataset.responses,s);
  const payload={format:"cardsort-analysis",version:2,exported_at:new Date().toISOString(),study:{id:activeDataset.study_id,name:activeDataset.study_name,type:activeDataset.sort_type},method:{similarity:"Fraction of completed responses that put two cards in the same group.",pair_agreement:"Mean max(similarity, 1 - similarity) across distinct pairs.",clustering:"Average linkage on 1 - similarity.",category_agreement:"Exact normalized names, most popular share."},summary:{responses:s.N,cards:s.n,mean_groups:s.meanGroups,pair_agreement:s.pairAgreement,mean_top_category_agreement:s.categoryAgreement,median_elapsed_seconds:s.medianDuration,timed_responses:s.durationCount},cards:s.cards,similarity_matrix:s.matrix,cluster_threshold:threshold/100,clusters:A.cutTree(s.tree,threshold/100).map((node,i)=>({cluster:i+1,cards:node.leaves.map(j=>s.cards[j]),mean_within_similarity:A.within(s.matrix,node.leaves)})),category_votes:s.categoryRows.map(r=>({card:r.card,agreement:r.agreement,votes:r.values})),card_category_matrix:{columns:categoryMatrix.columns,rows:categoryMatrix.rows.map(r=>({card:r.card,highest_count:r.max,counts:Object.fromEntries(r.counts)})),unassigned_count:0,missing_counts:0},responses:activeDataset.responses};
  download("cardsort-analysis-"+A.hash(activeDataset.key)+".json",JSON.stringify(payload,null,2),"application/json;charset=utf-8");
  announce("Analysis and response backup prepared for download.");
}
function clearDataset(){
  if(!activeDataset)return;const key=activeDataset.key,name=activeDataset.study_name,count=activeDataset.responses.length;
  showDialog("Clear this dataset?",'<p>Remove all '+count+' responses from <strong>'+esc(name)+'</strong> in this browser. Download the analysis backup first if you want to retain them.</p><div class="dialog-action"><button class="button secondary" data-close>Cancel</button><button class="button primary" id="confirm-clear-dataset">Clear dataset</button></div>');
  $("confirm-clear-dataset").onclick=()=>{responses=responses.filter(r=>A.stableKey(r)!==key);persist();selectedKey=null;activeTab="overview";closeDialog(false);render();$("analysis-drop").focus();announce("Dataset cleared.")};
}
$("analysis-drop").onclick=()=>$("analysis-files").click();
$("analysis-files").onchange=e=>importFiles(e.target.files);
$("analysis-drop").addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("Files")){e.preventDefault();$("analysis-drop").classList.add("over");e.dataTransfer.dropEffect="copy"}});
$("analysis-drop").addEventListener("dragleave",e=>{if(!$("analysis-drop").contains(e.relatedTarget))$("analysis-drop").classList.remove("over")});
$("analysis-drop").addEventListener("drop",e=>{e.preventDefault();$("analysis-drop").classList.remove("over");importFiles(e.dataTransfer.files)});
$("analysis-study").onchange=e=>{selectedKey=datasets[Number(e.target.value)].key;page=0;filter="";render()};
$("analysis-export").onclick=exportAnalysis;$("analysis-clear").onclick=clearDataset;
$("analysis-example").onclick=()=>{const demo=A.syntheticResponses(),known=new Set(responses.map(A.identity));for(const r of demo)if(!known.has(A.identity(r))&&responses.length<LIMIT)responses.push(r);selectedKey=A.stableKey(demo[0]);activeTab="overview";persist();render();announce("Synthetic demonstration dataset loaded.")};
document.querySelectorAll("[data-analysis-tab]").forEach(b=>b.onclick=()=>{activeTab=b.dataset.analysisTab;renderTab()});
window.AnalysisUI={render,addLocal,importFiles};
})();
