"use strict";
const $ = id => document.getElementById(id);
const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const paths = {
 layers:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h5"/>',
 pointer:'<path d="m4 4 7 17 2.5-7.5L21 11 4 4Z"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 1 1 4.8 2.4c-1.3.9-1.9 1.4-1.9 2.6M12 17h.01"/>',
 undo:'<path d="M8 8 4 12l4 4M4 12h10a5 5 0 0 1 0 10" transform="translate(0 -3)"/>',
 reset:'<path d="M3 12a9 9 0 1 1 2.7 6.4M3 12V5m0 7h7"/>',
 check:'<path d="m5 12 4 4 10-10"/>',
 stack:'<rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10M10 8h7m-7 4h5"/>',
 grip:'<circle cx="9" cy="5" r="1" fill="currentColor"/><circle cx="15" cy="5" r="1" fill="currentColor"/><circle cx="9" cy="12" r="1" fill="currentColor"/><circle cx="15" cy="12" r="1" fill="currentColor"/><circle cx="9" cy="19" r="1" fill="currentColor"/><circle cx="15" cy="19" r="1" fill="currentColor"/>',
 move:'<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3V10Z"/>',
 route:'<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 18h5a4 4 0 0 0 0-8h-4a2 2 0 0 1 0-4h5"/>',
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
 account:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M5 21h14"/>',
 folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10H3V7Z"/>',
 edit:'<path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4"/>',
 drop:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v5h16v-5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 save:'<path d="M4 3h13l4 4v14H3V3h1Zm3 0v6h9V3M7 21v-8h10v8"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
 link:'<path d="m10 14 4-4m-6 6-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m4 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0)"/>',
 import:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v6h16v-6"/>',
 lock:'<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
 play:'<path d="m8 5 12 7-12 7V5Z"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
 file:'<path d="M6 3h8l4 4v14H6V3Zm8 0v5h4M9 13h6m-6 4h6"/>'
};
Object.assign(paths,{
  upload:'<path d="M12 17V3m-4 4 4-4 4 4M4 15v6h16v-6"/>',
  users:'<path d="M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2m20 0v-2a5 5 0 0 0-4-5M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm9-8a4 4 0 0 1 0 8"/>',
  chart:'<path d="M4 3v18h17M8 17v-5m5 5V8m5 9V4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  grid:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>'
});
function svg(icon){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true" focusable="false">'+(paths[icon]||paths.folder)+'</svg>'}
function ico(icon,cl=""){return '<span class="icon '+cl+'" aria-hidden="true">'+svg(icon)+'</span>'}
function staticIcons(){document.querySelectorAll("[data-icon]").forEach(el=>{el.innerHTML=svg(el.dataset.icon);el.setAttribute("aria-hidden","true")})}
const sample = {
  v:1,study_id:"0d8721f6-11d0-4b88-aad0-1f9e67fdb726",name:"CCT333 Shared Bike Website",type:"hybrid",instructions:"",
  cards:["Homepage introduction","Quick links","About the project","Pickup station","Return station","Route options","Map and stations","Search","Service updates","Registration","Sign in and profile","Help and support"].map((label,i)=>({id:"c"+i,label})),
  categories:["Home","Plan a trip","Map and search","Account and help"].map((name,i)=>({id:"cat"+i,name}))
};
const clone=x=>JSON.parse(JSON.stringify(x));
function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)}
function normalize(raw){
  if(!raw||typeof raw!=="object")throw new Error("The study format is invalid.");
  if(!Array.isArray(raw.cards)||raw.cards.length<1||raw.cards.length>150)throw new Error("A study must include 1–150 cards.");
  const type=["open","closed","hybrid"].includes(raw.type)?raw.type:"hybrid";
  const categories=type==="open"?[]:Array.isArray(raw.categories)?raw.categories:[];
  if(categories.length>30)throw new Error("A study can include up to 30 predefined groups.");
  if(type==="closed"&&!categories.length)throw new Error("A closed sort needs at least one group.");
  const textVal=(s,max)=>String(s??"").trim().slice(0,max);
  const used=new Set();
  const uniqueId=(id,fallback)=>{let val=textVal(id,120)||fallback;if(used.has(val))val=fallback+"-"+uid();used.add(val);return val};
  const cards=raw.cards.map((c,i)=>{const label=textVal(typeof c==="string"?c:c?.label,180);if(!label)throw new Error("Every card needs a name.");return {id:uniqueId(c?.id,"c"+i),label}});
  const groups=categories.map((c,i)=>{const name=textVal(typeof c==="string"?c:c?.name,100);if(!name)throw new Error("Every group needs a name.");return {id:uniqueId(c?.id,"cat"+i),name}});
  return {v:1,study_id:textVal(raw.study_id,120)||uid(),name:textVal(raw.name,140)||"Untitled card sort",type,instructions:textVal(raw.instructions,1200),cards,categories:groups};
}
function encodeStudy(s){const bytes=new TextEncoder().encode(JSON.stringify(s));let binary="";bytes.forEach(b=>binary+=String.fromCharCode(b));return btoa(binary).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function decodeStudy(value){
  let token=String(value).trim();const found=token.match(/(?:#|[?&])s=([^&#]+)/);
  if(found)token=found[1];else if(token.startsWith("s="))token=token.slice(2);
  if(!/^[\w+\/=\-.%]+$/.test(token)||token.length>250000)throw new Error("Paste a valid study link containing #s=.");
  try{token=decodeURIComponent(token).replace(/-/g,"+").replace(/_/g,"/");const binary=atob(token.padEnd(Math.ceil(token.length/4)*4,"="));return normalize(JSON.parse(new TextDecoder().decode(Uint8Array.from(binary,x=>x.charCodeAt(0)))))}catch(e){throw new Error("This link could not be read. Check that the entire study link was copied.")}
}
const ACTIVE_KEY="cardsort-studio:active-study:v2";
function readActiveStudy(){
  if(location.hash.startsWith("#s=")){try{return decodeStudy(location.hash)}catch{setTimeout(()=>announce("The study link could not be read. Create or import a study."),100)}}
  try{const old=localStorage.getItem(ACTIVE_KEY);if(old)return normalize(JSON.parse(old))}catch{}
  return null;
}
let selectedStudy=readActiveStudy(),hasActiveStudy=!!selectedStudy,study=selectedStudy||normalize(sample),draftBase=selectedStudy;
function saveActiveStudy(){try{localStorage.setItem(ACTIVE_KEY,JSON.stringify(study))}catch{}}
const hashCode=s=>{let v=0;for(const c of s)v=(Math.imul(31,v)+c.charCodeAt(0))|0;return v.toString(36)};
function storageKey(){return "cardsort-studio:v1:"+study.study_id+":"+hashCode(JSON.stringify(study))}
function initialState(){return {groups:study.categories.map(g=>({...g,preset:true})),assignments:{},participant:"",notes:"",response_id:uid(),started_at:"",completed_at:"",saved_to_analysis:false}}
function loadState(){
  const fresh=initialState();
  try{
    const loaded=JSON.parse(localStorage.getItem(storageKey())||"null");
    if(!loaded)return fresh;
    const extras=study.type==="closed"?[]:(Array.isArray(loaded.groups)?loaded.groups:[]).filter(g=>g&&!g.preset&&typeof g.id==="string"&&typeof g.name==="string"&&g.name.trim()&&!fresh.groups.some(x=>x.id===g.id)).slice(0,50);
    const groups=[...fresh.groups,...extras.map(g=>({id:g.id,name:g.name.slice(0,100),preset:false}))];
    const assignments=Object.create(null);
    for(const card of study.cards){const id=loaded.assignments?.[card.id];if(groups.some(g=>g.id===id))assignments[card.id]=id;}
    return {groups,assignments,participant:String(loaded.participant||"").slice(0,120),notes:String(loaded.notes||"").slice(0,2000),response_id:typeof loaded.response_id==="string"?loaded.response_id:fresh.response_id,started_at:typeof loaded.started_at==="string"?loaded.started_at:"",completed_at:typeof loaded.completed_at==="string"?loaded.completed_at:"",saved_to_analysis:loaded.saved_to_analysis===true};
  }catch{return fresh}
}
let state=loadState(),history=[],activeView="setup",opener=null,dragged=null;
function announce(message){$("live-status").textContent="";requestAnimationFrame(()=>$("live-status").textContent=message)}
function save(){try{localStorage.setItem(storageKey(),JSON.stringify(state));$("save-status").textContent="Progress saved on this device";}catch{$("save-status").textContent="Progress is not saved; export before closing."}}
function remember(){history.push(clone(state));if(history.length>80)history.shift();if(!state.started_at)state.started_at=new Date().toISOString();state.completed_at="";state.saved_to_analysis=false}
function cardName(id){return study.cards.find(c=>c.id===id)?.label||"Card"}
function groupName(id){return state.groups.find(g=>g.id===id)?.name||"Unsorted cards"}
function assignment(id){return Object.prototype.hasOwnProperty.call(state.assignments,id)?state.assignments[id]:""}
function cardsOf(id){return study.cards.filter(c=>(assignment(c.id)||"")===id)}
function groupIcon(name){name=name.toLowerCase();return name.includes("home")?"home":name.includes("trip")||name.includes("route")?"route":name.includes("map")||name.includes("search")?"map":name.includes("account")||name.includes("help")?"account":"folder"}
function cardHTML(c){
  return '<button type="button" class="card-item" draggable="true" data-card="'+esc(c.id)+'" aria-label="'+esc(c.label+". Move card from "+groupName(assignment(c.id)))+'">'+ico("grip","grip")+'<span class="card-text">'+esc(c.label)+'</span>'+ico("move","move-mark")+'</button>';
}
function renderBoard(){
  $("study-title").textContent=study.name;
  document.title="CardSort Studio — "+study.name;
  $("study-mode").textContent=study.type[0].toUpperCase()+study.type.slice(1)+" card sort";
  $("study-instructions").textContent=study.instructions|| (study.type==="open"?"Create groups and organise the cards in a way that makes sense to you. Give each group a meaningful name.":study.type==="closed"?"Organise the cards into the predefined groups in a way that makes sense to you.":"Organise the cards into groups in a way that makes sense to you. Use the groups provided, or create your own.");
  const pool=cardsOf(""),total=study.cards.length,sorted=total-pool.length;
  $("pool-count").textContent=pool.length+" "+(pool.length===1?"card":"cards")+" remaining";
  $("pool-list").innerHTML=pool.length?pool.map(cardHTML).join(""):'<div class="empty-pool">'+ico("check")+'<span>All cards are sorted!</span></div>';
  $("progress").max=total;$("progress").value=sorted;
  $("progress-count").textContent=sorted+" of "+total+" sorted";
  $("undo-btn").disabled=!history.length;
  $("finish-btn").disabled=sorted!==total;
  $("reset-btn").disabled=sorted===0&&state.groups.every(g=>g.preset)&&!state.participant&&!state.notes;
  $("add-group").hidden=study.type==="closed";
  $("groups-hint").textContent=study.type==="closed"?"Place each card in one of the predefined groups.":study.type==="open"?"Create groups and give them meaningful names.":"Use the predefined groups or add one of your own.";
  $("group-grid").innerHTML=state.groups.map((g,i)=>{
    const cards=cardsOf(g.id);
    return '<section class="group" data-zone="'+esc(g.id)+'" aria-label="'+esc(g.name)+', '+cards.length+' cards"><div class="group-heading"><span class="section-icon tone-'+(i%5)+'">'+ico(groupIcon(g.name))+'</span><div class="heading-body"><h3>'+esc(g.name)+'</h3><p class="group-meta">'+cards.length+' '+(cards.length===1?"card":"cards")+'</p></div>'+(!g.preset?'<button class="icon-btn" data-edit-group="'+esc(g.id)+'" aria-label="'+esc("Edit group "+g.name)+'">'+ico("edit")+'</button>':"")+'</div><div class="group-list">'+(cards.length?cards.map(cardHTML).join(""):'<div class="empty-zone">'+ico("drop")+'<span>Drop cards here</span></div>')+'</div></section>';
  }).join("")+(study.type!=="closed"?'<button class="new-group-card" id="add-tile">'+ico("plus")+'<span>Create a group</span></button>':"");
  save();
}
function focusCard(id){if(id){const btn=[...document.querySelectorAll("[data-card]")].find(e=>e.dataset.card===id);btn?.focus({preventScroll:true})}}
function move(cardId,groupId,focus=true){
  if(!study.cards.some(c=>c.id===cardId)|| (groupId&&!state.groups.some(g=>g.id===groupId))||assignment(cardId)===groupId)return;
  remember();
  if(groupId)Object.defineProperty(state.assignments,cardId,{value:groupId,configurable:true,writable:true,enumerable:true});else delete state.assignments[cardId];
  renderBoard();announce(cardName(cardId)+" moved to "+groupName(groupId)+". "+$("progress-count").textContent+".");
  if(focus)focusCard(cardId);
}
function setView(view){
  if(view==="sort"&&!hasActiveStudy){view="setup";announce("Create or import a study first.")}
  activeView=view;
  for(const name of ["setup","sort","analysis"]){
    $(name+"-view").hidden=view!==name;
    const e=$("nav-"+name);e.classList.toggle("active",view===name);
    if(view===name)e.setAttribute("aria-current","page");else e.removeAttribute("aria-current");
  }
  $("nav-sort").disabled=!hasActiveStudy;
  if(view==="setup"){populateForm();document.title="CardSort Studio — Study setup";}
  else if(view==="sort"){if(!state.started_at)state.started_at=new Date().toISOString();renderBoard();}
  else {document.title="CardSort Studio — Analysis results";window.AnalysisUI?.render();}
}
function populateForm(base=hasActiveStudy?study:null){
  draftBase=base;
  $("study-name").value=base?.name||"";$("sort-type").value=base?.type||"hybrid";$("instructions").value=base?.instructions||"";
  $("cards-input").value=base?.cards.map(c=>c.label).join("\n")||"";$("categories-input").value=base?.categories.map(c=>c.name).join("\n")||"";updateType();
  $("setup-error").hidden=true;$("share-link").hidden=true;$("share-label").hidden=true;
  $("active-study-name").textContent=hasActiveStudy?study.name+" · "+study.cards.length+" cards · "+study.type+" sort":"No active study yet. Start a study to generate a participant link.";
  $("active-study-controls").hidden=!hasActiveStudy;$("copy-link").disabled=!hasActiveStudy;
}
function updateType(){const open=$("sort-type").value==="open";$("categories-input").disabled=open;$("categories-input").required=$("sort-type").value==="closed";$("categories-help").textContent=open?"Open sorts use groups created by participants.":"Enter one group per line."}
function setStudy(next){
  study=normalize(next);hasActiveStudy=true;history=[];state=loadState();saveActiveStudy();
  window.history.replaceState(null,"",location.pathname+location.search);
  setView("sort");$("study-title").setAttribute("tabindex","-1");$("study-title").focus();announce("Study loaded: "+study.name);
}
function startNewResponse(trigger=document.activeElement){
  if(!hasActiveStudy)return;
  showDialog("Start a new response?",'<p>Keep the same study and begin with every card unsorted. '+(state.saved_to_analysis?"Your saved response remains in Analysis results.":"Export or save the current response first if you need to retain it.")+'</p><div class="dialog-action"><button class="button secondary" data-close>Cancel</button><button class="button primary" id="confirm-new-response">Start new response</button></div>',trigger);
  $("confirm-new-response").onclick=()=>{state=initialState();history=[];closeDialog(false);setView("sort");$("study-title").setAttribute("tabindex","-1");$("study-title").focus();announce("A new participant response is ready.")};
}
function linkForStudy(){return location.origin+location.pathname+"#s="+encodeStudy(study)}
const dialog=$("dialog");
function showDialog(title,body,from=document.activeElement){
  if(dialog.open)dialog.close();
  opener=from;
  $("dialog-content").innerHTML='<div class="dialog-head"><h2 id="dialog-title">'+esc(title)+'</h2><button class="icon-btn" type="button" data-close aria-label="Close dialog">'+ico("close")+'</button></div><div class="dialog-body">'+body+'</div>';
  dialog.showModal();
  const first=dialog.querySelector("[data-autofocus]")||dialog.querySelector("input,textarea,button:not([data-close]):not(:disabled)")||dialog.querySelector("[data-close]");
  first?.focus();
}
function closeDialog(restore=true){if(!restore)opener=null;dialog.close()}
dialog.addEventListener("close",()=>{if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null});
dialog.addEventListener("click",e=>{if(e.target.closest("[data-close]"))closeDialog()});
function openMove(id,trigger){
  const source=assignment(id);
  const choices=[{id:"",name:"Unsorted cards"},...state.groups];
  showDialog("Move card",'<p>Choose a group for <strong>'+esc(cardName(id))+'</strong>.</p>'+choices.map(g=>'<button class="choice'+(g.id===source?" current":"")+'" data-move-to="'+esc(g.id)+'" '+(g.id===source?"disabled":"")+'>'+ico(g.id?groupIcon(g.name):"stack")+'<span class="choice-label">'+esc(g.name)+'</span>'+(g.id===source?'<span class="choice-note">Current</span>':ico("move"))+'</button>').join("")+(study.type!=="closed"?'<button class="button secondary full" id="move-new">'+ico("plus")+'Create a new group</button>':""),trigger);
  dialog.querySelectorAll("[data-move-to]").forEach(btn=>btn.onclick=()=>{closeDialog(false);move(id,btn.dataset.moveTo);});
  const create=$("move-new");if(create)create.onclick=()=>{closeDialog(false);setTimeout(()=>openGroup(null,id,trigger),0)};
}
function openGroup(groupId,cardId=null,trigger=document.activeElement){
  const group=state.groups.find(g=>g.id===groupId);
  if(group?.preset||study.type==="closed")return;
  showDialog(group?"Edit group":"Create a group",'<form id="group-form" class="dialog-body"><div class="dialog-field"><label for="group-name">Group name</label><input id="group-name" data-autofocus required maxlength="100" value="'+esc(group?.name||"")+'" placeholder="e.g. My rides"></div><p class="error" id="group-error" role="alert" hidden></p><div class="dialog-action">'+(group?'<button type="button" class="button secondary" id="delete-group">'+ico("trash")+'Delete group</button>':"")+'<button type="button" class="button secondary" data-close>Cancel</button><button class="button primary" type="submit">'+(group?"Save changes":"Create group")+'</button></div></form>',trigger);
  $("group-form").onsubmit=e=>{e.preventDefault();const name=$("group-name").value.trim();const err=$("group-error");if(!name||state.groups.some(g=>g.id!==groupId&&g.name.toLowerCase()===name.toLowerCase())){err.hidden=false;err.textContent=name?"A group with that name already exists.":"Enter a group name.";return}
    if(!group&&state.groups.length>=50){err.hidden=false;err.textContent="You can create up to 50 groups.";return}
    remember();let newId=groupId;if(group){group.name=name}else{newId="custom-"+uid();state.groups.push({id:newId,name,preset:false})}
    if(cardId)Object.defineProperty(state.assignments,cardId,{value:newId,configurable:true,writable:true,enumerable:true});
    closeDialog(false);renderBoard();announce(group?"Group renamed to "+name:cardId?cardName(cardId)+" moved to new group "+name:"Created group "+name);
    if(cardId)focusCard(cardId);else if(group)document.querySelector('[data-edit-group="'+CSS.escape(groupId)+'"]')?.focus();else $("add-group").focus();
  };
  if(group)$("delete-group").onclick=()=>{closeDialog(false);setTimeout(()=>showDeleteGroup(group,trigger),0)};
}
function showDeleteGroup(group,trigger){
  showDialog("Delete group?",'<p>Delete <strong>'+esc(group.name)+'</strong>? Its cards will return to Unsorted cards.</p><div class="dialog-action"><button type="button" class="button secondary" data-close>Cancel</button><button type="button" class="button primary" id="confirm-delete">Delete group</button></div>',trigger);
  $("confirm-delete").onclick=()=>{remember();state.groups=state.groups.filter(g=>g.id!==group.id);for(const c of study.cards)if(assignment(c.id)===group.id)delete state.assignments[c.id];closeDialog(false);renderBoard();$("add-group").focus();announce("Deleted group "+group.name+". Its cards are now unsorted.")};
}
function showReset(){
  showDialog("Reset your sort?",'<p>All cards will return to Unsorted cards, and any groups you created will be removed. The study itself will not change.</p><div class="dialog-action"><button class="button secondary" data-close>Cancel</button><button id="confirm-reset" class="button primary">Reset sorting</button></div>');
  $("confirm-reset").onclick=()=>{remember();const id=state.response_id;state=initialState();state.response_id=id;state.started_at=new Date().toISOString();closeDialog(false);renderBoard();$("undo-btn").focus();announce("Sorting reset. All cards are unsorted.")};
}
function showHelp(trigger){
  showDialog("How to use CardSort Studio",'<ol class="instructions-list"><li><strong>Sort cards.</strong> Drag a card into a group, or click or tap a card and choose a destination.</li><li><strong>Use your keyboard.</strong> Tab to a card, press Enter or Space, then Tab to a group and press Enter.</li><li><strong>Create groups.</strong> In hybrid and open studies, use Add group. You can rename or delete groups you create.</li><li><strong>Undo or reset.</strong> Undo reverses the last change. Reset returns all cards to the unsorted list.</li><li><strong>Export.</strong> After every card is sorted, select Finish sorting and download your results or save to analysis.</li><li><strong>Analyse.</strong> Open Analysis results and import multiple response JSON files from the same study.</li></ol><p>Progress is stored locally when available. No identifying details are required.</p><div class="dialog-action"><button class="button primary" data-close>Got it</button></div>',trigger);
}
function resultData(){
  const completed=state.completed_at||new Date().toISOString();
  const elapsed=state.started_at?Math.max(0,Math.round((Date.parse(completed)-Date.parse(state.started_at))/1000)):null;
  return {version:2,response_id:state.response_id,study_id:study.study_id,study_name:study.name,sort_type:study.type,started_at:state.started_at,completed_at:completed,duration_seconds:Number.isFinite(elapsed)?elapsed:null,exported_at:new Date().toISOString(),participant:state.participant,notes:state.notes,groups:state.groups.map(g=>({id:g.id,name:g.name,predefined:g.preset})),assignments:study.cards.map(c=>({card_id:c.id,card_label:c.label,group_id:assignment(c.id),group_name:groupName(assignment(c.id))}))};
}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function csvCell(x){let s=String(x??"");if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function csvDownload(name,header,rows){download(name,"\ufeff"+[header,...rows].map(row=>row.map(csvCell).join(",")).join("\r\n"),"text/csv;charset=utf-8")}
function syncResultFields(){if($("participant")){state.participant=$("participant").value.trim();state.notes=$("result-notes").value;save()}}
function responseFileName(r){return "cardsort-"+(r.participant||r.response_id.slice(0,8)).replace(/[^a-zA-Z0-9_-]/g,"_").slice(0,40)}
function exportResult(format){
  syncResultFields();const r=resultData();
  if(format==="json")download(responseFileName(r)+".json",JSON.stringify(r,null,2),"application/json;charset=utf-8");
  else{const header=["study_id","study_name","response_id","participant","sort_type","card_id","card_label","group_id","group_name","notes","completed_at","duration_seconds"];const rows=r.assignments.map(a=>[r.study_id,r.study_name,r.response_id,r.participant,r.sort_type,a.card_id,a.card_label,a.group_id,a.group_name,r.notes,r.completed_at,r.duration_seconds]);csvDownload(responseFileName(r)+".csv",header,rows)}
  announce(format.toUpperCase()+" results prepared for download.");
}
function saveResultToAnalysis(){
  syncResultFields();const r=resultData();
  try{const status=window.AnalysisUI.addLocal(r);state.saved_to_analysis=true;save();$("result-save-status").textContent=status.persisted?"Response saved in Analysis results on this device.":"Response added to this session only. Export a backup before closing.";$("save-analysis").innerHTML=ico("check")+"Update saved response";announce("Response saved to Analysis results.")}
  catch(e){$("result-save-status").textContent=e.message;announce(e.message)}
}
function showFinish(){
  if(cardsOf("").length)return;
  if(!state.completed_at){state.completed_at=new Date().toISOString();save()}
  showDialog("Review and export",'<div class="completion">'+ico("check")+'All '+study.cards.length+' cards sorted.</div><div class="result-list">'+state.groups.map(g=>'<div class="result-row"><span>'+esc(g.name)+'</span><strong>'+cardsOf(g.id).length+'</strong></div>').join("")+'</div><div class="dialog-field"><label for="participant">Participant code (optional)</label><input id="participant" maxlength="120" value="'+esc(state.participant)+'" placeholder="e.g. P01"></div><div class="dialog-field"><label for="result-notes">Comments (optional)</label><textarea id="result-notes" rows="3" maxlength="2000">'+esc(state.notes)+'</textarea></div><div class="dialog-action"><button class="button secondary" id="export-json">'+ico("file")+'Download JSON</button><button class="button primary" id="export-csv">'+ico("file")+'Download CSV</button></div><div class="result-controls"><p id="result-save-status" role="status">'+(state.saved_to_analysis?"This response was saved to Analysis results.":"Save this response into your analysis workspace, or import its JSON later.")+'</p><button class="button primary" id="save-analysis">'+ico("chart")+(state.saved_to_analysis?"Update saved response":"Save to analysis")+'</button><button class="button secondary" id="review-analysis">'+ico("grid")+'Open analysis results</button><button class="button secondary" id="review-new-response">'+ico("plus")+'Start another response</button></div>');
  $("export-json").onclick=()=>exportResult("json");$("export-csv").onclick=()=>exportResult("csv");
  $("save-analysis").onclick=saveResultToAnalysis;$("review-analysis").onclick=()=>{syncResultFields();closeDialog(false);setView("analysis");$("analysis-heading").setAttribute("tabindex","-1");$("analysis-heading").focus()};
  $("review-new-response").onclick=()=>{syncResultFields();closeDialog(false);setTimeout(()=>startNewResponse($("new-response-btn")),0)};
  $("participant").onchange=()=>{syncResultFields()};$("result-notes").onchange=()=>{syncResultFields()};
}
// Click or keyboard activation works without dragging, including on touch devices.
document.addEventListener("click",e=>{
 const card=e.target.closest("[data-card]");if(card){openMove(card.dataset.card,card);return}
 const edit=e.target.closest("[data-edit-group]");if(edit){openGroup(edit.dataset.editGroup,null,edit);return}
 if(e.target.closest("#add-tile"))openGroup(null,null,e.target.closest("#add-tile"));
});
document.addEventListener("dragstart",e=>{const card=e.target.closest("[data-card]");if(!card)return;dragged=card.dataset.card;e.dataTransfer.setData("text/plain",dragged);e.dataTransfer.effectAllowed="move";card.classList.add("dragging")});
document.addEventListener("dragover",e=>{const zone=e.target.closest("[data-zone]");if(zone&&dragged){e.preventDefault();e.dataTransfer.dropEffect="move";document.querySelectorAll(".drop-active").forEach(x=>{if(x!==zone)x.classList.remove("drop-active")});zone.classList.add("drop-active")}});
document.addEventListener("dragleave",e=>{const zone=e.target.closest("[data-zone]");if(zone&&!zone.contains(e.relatedTarget))zone.classList.remove("drop-active")});
document.addEventListener("drop",e=>{const zone=e.target.closest("[data-zone]");if(zone&&dragged){e.preventDefault();const id=dragged;dragged=null;document.querySelectorAll(".drop-active,.dragging").forEach(x=>x.classList.remove("drop-active","dragging"));move(id,zone.dataset.zone,false)}});
document.addEventListener("dragend",()=>{dragged=null;document.querySelectorAll(".drop-active,.dragging").forEach(x=>x.classList.remove("drop-active","dragging"))});
$("nav-sort").onclick=()=>setView("sort");$("nav-setup").onclick=()=>setView("setup");$("nav-analysis").onclick=()=>setView("analysis");
$("brand-link").onclick=e=>{e.preventDefault();setView("setup")};
$("help-btn").onclick=e=>showHelp(e.currentTarget);$("footer-help").onclick=e=>showHelp(e.currentTarget);
$("add-group").onclick=e=>openGroup(null,null,e.currentTarget);
$("undo-btn").onclick=()=>{if(!history.length)return;state=history.pop();renderBoard();if($("undo-btn").disabled)$("progress-heading").setAttribute("tabindex","-1"),$("progress-heading").focus();announce("Last change undone. "+$("progress-count").textContent+".")};
$("reset-btn").onclick=showReset;$("finish-btn").onclick=showFinish;
$("new-response-btn").onclick=e=>startNewResponse(e.currentTarget);$("setup-new-response").onclick=e=>startNewResponse(e.currentTarget);$("resume-sort").onclick=()=>setView("sort");
$("sort-type").onchange=updateType;
$("setup-form").onsubmit=e=>{e.preventDefault();const err=$("setup-error");try{
  const lines=id=>$(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const cards=lines("cards-input"), categories=$("sort-type").value==="open"?[]:lines("categories-input");
  const name=$("study-name").value.trim();if(!name)throw new Error("Enter a study name.");
  if(new Set(categories.map(x=>x.toLowerCase())).size!==categories.length)throw new Error("Group names must be unique.");
  const type=$("sort-type").value,instructions=$("instructions").value.trim();
  const unchanged=draftBase&&draftBase.name===name&&draftBase.type===type&&draftBase.instructions===instructions&&JSON.stringify(draftBase.cards.map(c=>c.label))===JSON.stringify(cards)&&JSON.stringify(draftBase.categories.map(c=>c.name))===JSON.stringify(categories);
  const next=unchanged?draftBase:normalize({name,type,instructions,study_id:uid(),cards:cards.map((label,i)=>({id:"c"+i,label})),categories:categories.map((name,i)=>({id:"cat"+i,name}))});
  err.hidden=true;setStudy(next);
}catch(ex){err.textContent=ex.message;err.hidden=false}};
$("copy-link").onclick=async()=>{const link=linkForStudy();const input=$("share-link");input.value=link;input.hidden=false;$("share-label").hidden=false;try{await navigator.clipboard.writeText(link);announce("Study link copied.");$("copy-link").innerHTML=ico("check")+"Copied study link";setTimeout(()=>$("copy-link").innerHTML=ico("copy")+"Copy study link",1800)}catch{input.focus();input.select();announce("Select and copy the study link.")}};
$("import-btn").onclick=()=>{const err=$("import-error");try{const next=decodeStudy($("import-link").value);err.hidden=true;setStudy(next)}catch(e){err.textContent=e.message;err.hidden=false}};
$("sample-btn").onclick=()=>{populateForm(normalize(sample));announce("Example study loaded into the setup form.")};
$("blank-btn").onclick=()=>{populateForm(null);$("study-name").focus();announce("Blank study template ready.")};
window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#s=")){try{study=decodeStudy(location.hash);hasActiveStudy=true;history=[];state=loadState();saveActiveStudy();setView("sort")}catch(e){announce(e.message)}}});
staticIcons();
if(hasActiveStudy&&location.hash.startsWith("#s=")){saveActiveStudy();setView("sort")}else setView("setup");

