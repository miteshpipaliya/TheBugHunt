'use strict';
const root=document.getElementById('view'), notice=document.getElementById('notice');
const KEY='the-bug-hunt-v1', esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateKey(new Date()), shift=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dateKey(d)};
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(new Date(s+'T12:00:00').getTime())&&dateKey(new Date(s+'T12:00:00'))===s;
const id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const rows=window.CURRICULUM.trim().split('\n').map(r=>r.split('|')), sections=[];
for(let i=0;i<8;i++){const base=i*6;sections.push({key:String.fromCharCode(65+i),name:rows[base][0],topics:rows[base][1].split(';'),projects:rows.slice(base+1,base+6).map(r=>({name:r[0],features:r[1].split(';'),tests:r[2].split(';')}))})}
const capstones=rows.slice(49,52).map(r=>({name:r[0],features:r[1].split(';'),tests:r[2].split(';')}));
const topicIds=sections.flatMap(s=>s.topics.map((_,i)=>s.key+'-t'+i));
const projectIds=sections.flatMap(s=>s.projects.map((_,i)=>s.key+'-p'+i)).concat(capstones.map((_,i)=>'Z-p'+i));
const empty=()=>({version:1,topics:{},projects:{},todos:[],journal:[],screen:[],activity:{}});
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const short=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function validate(raw){
 if(!plain(raw)||raw.version!==1||!plain(raw.topics)||!plain(raw.projects)||!plain(raw.activity)||!Array.isArray(raw.todos)||!Array.isArray(raw.journal)||!Array.isArray(raw.screen))throw Error('Invalid Bug Hunt backup.');
 const out=empty();
 for(const k of topicIds)if(raw.topics[k]===true)out.topics[k]=true;
 for(const k of projectIds)if(raw.projects[k]===true)out.projects[k]=true;
 const seen=new Set();const take=(a,fn)=>{if(a.length>20000)throw Error('Backup too large.');return a.map(x=>{if(!plain(x)||!validDate(x.date)||!short(x.id,120)||seen.has(x.id))throw Error('Invalid or duplicate record.');seen.add(x.id);return fn(x)});};
 out.todos=take(raw.todos,x=>{const title=short(x.title,300);if(!title||typeof x.done!=='boolean')throw Error('Invalid task.');return{id:x.id,date:x.date,title,done:x.done}});
 out.journal=take(raw.journal,x=>{const title=short(x.title,200),body=short(x.body,20000);if(!title||!body)throw Error('Invalid journal.');return{id:x.id,date:x.date,title,body}});
 const appDays=new Set();
 out.screen=take(raw.screen,x=>{const app=short(x.app,80),minutes=x.minutes,k=x.date+'|'+app.toLowerCase();if(!app||!Number.isInteger(minutes)||minutes<0||minutes>1440||appDays.has(k))throw Error('Invalid screen-time record.');appDays.add(k);return{id:x.id,date:x.date,app,minutes}});
 for(const [k,v] of Object.entries(raw.activity)){if(validDate(k)&&Number.isSafeInteger(v)&&v>0)out.activity[k]=Math.min(v,10000)}
 return out;
}
let state=empty(), initialError='';
try{const saved=localStorage.getItem(KEY);if(saved)state=validate(JSON.parse(saved))}catch(e){initialError='Stored data could not be read. Export a backup if possible before making changes. '+e.message}
function message(s,error=false){notice.textContent=s;notice.className=error?'error':''}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){message('Changes are in memory only: browser storage failed. Export a backup now.',true);return false}}
function activity(){const d=today();state.activity[d]=Math.min(10000,(state.activity[d]||0)+1)}
let page='overview',taskDate=today(),journalDate=today(),screenDate=today(),month=today().slice(0,7),sectionFilter='all',editing={todo:null,journal:null,screen:null};
const count=(obj,keys)=>keys.filter(k=>obj[k]).length, percent=(n,d)=>d?Math.round(n/d*100):0;
const bar=(n,d)=>'<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent(n,d)+'" aria-label="Completion"><i style="width:'+percent(n,d)+'%"></i></div>';
const metric=(label,value,detail)=>'<div class="card"><small>'+esc(label)+'</small><div class="metric">'+esc(value)+'</div><small>'+esc(detail)+'</small></div>';
const head=(title,sub)=>'<div class="hero"><div class="eyebrow">THE BUG HUNT / '+esc(page.toUpperCase())+'</div><h1>'+esc(title)+'</h1><p class="intro">'+esc(sub)+'</p></div>';
const btn=(action,key,label,cls='small')=>'<button type="button" class="'+cls+'" data-action="'+action+'" data-id="'+esc(key)+'">'+esc(label)+'</button>';
const dateInput=(field,value,label,type='date')=>'<label>'+esc(label)+'<input type="'+type+'" data-field="'+field+'" value="'+esc(value)+'" required></label>';
const check=(kind,key,label,done)=>'<label class="check"><input type="checkbox" data-kind="'+kind+'" data-id="'+esc(key)+'" '+(done?'checked':'')+'><span>'+esc(label)+'</span></label>';
const duration=m=>Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
function streaks(){
 const days=Object.keys(state.activity).filter(d=>d<=today()).sort();let best=0,run=0,prev='';
 for(const d of days){run=prev&&shift(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d}
 let cur=0,d=today();if(!state.activity[d])d=shift(d,-1);while(state.activity[d]){cur++;d=shift(d,-1)}
 return{current:cur,best,active:days.length};
}
function heatmap(){
 const end=today(),start=shift(end,-364),offset=(new Date(start+'T12:00:00').getDay()+6)%7;
 let html='<div class="heat-scroll"><div class="heat" aria-label="Learning activity in the past 365 days">';
 for(let i=0;i<offset;i++)html+='<span class="cell blank" aria-hidden="true"></span>';
 for(let i=0;i<365;i++){const d=shift(start,i),v=state.activity[d]||0,lev=v===0?0:v===1?1:v<=3?2:v<=6?3:4;html+='<span class="cell" data-level="'+lev+'" title="'+d+': '+v+' actions" aria-label="'+d+': '+v+' actions"></span>'}
 return html+'</div></div><div class="legend">Less '+[0,1,2,3,4].map(i=>'<i class="cell" data-level="'+i+'"></i>').join('')+' More</div>';
}
function overview(){
 const t=count(state.topics,topicIds),p=count(state.projects,projectIds),s=streaks(),tasks=state.todos.filter(x=>x.date===today()),done=tasks.filter(x=>x.done).length;
 let html=head('Build your engineering instinct.','One small win every day. Track what you can actually build, not just what you watch.');
 html+='<div class="grid">'+metric('Curriculum',percent(t+p,topicIds.length+projectIds.length)+'%',t+' / '+topicIds.length+' concepts')+metric('Projects',p+' / '+projectIds.length,'40 practice + 3 capstones')+metric('Current streak',s.current+' days','Best: '+s.best+' days')+metric('Today’s tasks',done+' / '+tasks.length,'Daily checklist')+'</div>';
 html+='<section class="card"><div class="line"><h2>Learning activity</h2><small>'+s.active+' active days · last 365 days shown</small></div>'+heatmap()+'<p class="muted">Activity counts completed concepts, projects and tasks, and new journal entries or screen-time records. Streaks use local calendar days.</p></section>';
 html+='<div class="split"><section class="card"><h2>Curriculum progress</h2>';
 for(const a of sections){const n=count(state.topics,a.topics.map((_,i)=>a.key+'-t'+i))+count(state.projects,a.projects.map((_,i)=>a.key+'-p'+i)),d=a.topics.length+a.projects.length;html+='<div class="line"><span>'+a.key+' · '+esc(a.name)+'</span><small>'+n+'/'+d+'</small></div>'+bar(n,d)}
 html+='<a class="accent" href="#curriculum">Open curriculum →</a></section><div><section class="card"><h2>Today’s checklist</h2>'+ (tasks.length?tasks.map(x=>check('todo',x.id,x.title,x.done)).join(''):'<p class="empty">No tasks yet. Plan your next small win.</p>')+'<p><a class="accent" href="#today">Manage daily tasks →</a></p></section><section class="card"><h2>Latest journal entry</h2>';
 const j=[...state.journal].sort((a,b)=>b.date.localeCompare(a.date)).at(0);
 html+=j?'<div class="date">'+esc(j.date)+'</div><h3>'+esc(j.title)+'</h3><p>'+esc(j.body.slice(0,240))+'</p>':'<p class="empty">Record your first engineering lesson.</p>';
 return html+'<a class="accent" href="#journal">Open journal →</a></section></div></div>';
}
function projectCard(p,key,index){
 return '<details class="project" data-project="'+key+'"><summary><span class="tag">'+(index+1).toString().padStart(2,'0')+'</span> '+esc(p.name)+' '+(state.projects[key]?' ✓':'')+'</summary><h3 style="margin-top:15px">What to build</h3><ul>'+p.features.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><h3>Pass criteria</h3><ul>'+p.tests.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'+check('project',key,'I built this independently and verified all pass criteria.',!!state.projects[key])+'</details>';
}
function curriculum(){
 let html=head('Your engineering curriculum','Eight sections, 96 concept checks, 40 practice projects and three integrated capstones. Check a concept only when you can explain and apply it.');
 html+='<div class="toolbar"><label>Show section<select data-field="section">'+[['all','All sections'],...sections.map(s=>[s.key,s.key+' · '+s.name]),['Z','Capstones']].map(([k,n])=>'<option value="'+k+'" '+(sectionFilter===k?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label></div>';
 for(const s of sections){if(sectionFilter!=='all'&&sectionFilter!==s.key)continue;
 const t=count(state.topics,s.topics.map((_,i)=>s.key+'-t'+i)),p=count(state.projects,s.projects.map((_,i)=>s.key+'-p'+i));
 html+='<section class="card"><div class="line"><h2>'+s.key+' / '+esc(s.name)+'</h2><span class="tag">'+percent(t+p,s.topics.length+s.projects.length)+'%</span></div>'+bar(t+p,s.topics.length+s.projects.length)+'<p class="progress-label">'+t+'/'+s.topics.length+' concepts · '+p+'/'+s.projects.length+' projects</p><div class="split"><div><h3>Concept checklist</h3>'+s.topics.map((x,i)=>check('topic',s.key+'-t'+i,x,!!state.topics[s.key+'-t'+i])).join('')+'</div><div><h3>Build missions</h3>'+s.projects.map((p,i)=>projectCard(p,s.key+'-p'+i,i)).join('')+'</div></div></section>'}
 if(sectionFilter==='all'||sectionFilter==='Z')html+='<section class="card"><h2>Final capstones</h2><p class="muted">For each: Flask renders the web UI, FastAPI owns data and business logic, SQLite stores records, SQL powers reports, HTML/JS connect the browser and Git/GitHub track delivery.</p>'+capstones.map((p,i)=>projectCard(p,'Z-p'+i,i)).join('')+'</section>';
 return html;
}
function daily(){
 const items=state.todos.filter(x=>x.date===taskDate),edit=state.todos.find(x=>x.id===editing.todo);
 return head('Daily tasks','Plan a focused day. Complete what matters and leave a clear record.')+'<div class="card"><div class="toolbar">'+dateInput('taskDate',taskDate,'Task date')+'</div><form id="todo-form" class="form-grid"><label class="wide">Task<input name="title" maxlength="300" placeholder="e.g. Implement one CRUD route" value="'+esc(edit?.title||'')+'" required></label><div class="row"><button class="primary">'+(edit?'Save changes':'Add task')+'</button>'+(edit?btn('cancel','todo','Cancel'):'')+'</div></form></div><div class="card"><div class="line"><h2>Checklist · '+esc(taskDate)+'</h2><small>'+items.filter(x=>x.done).length+'/'+items.length+' complete</small></div>'+bar(items.filter(x=>x.done).length,items.length)+(items.length?items.map(x=>'<div class="entry line">'+check('todo',x.id,x.title,x.done)+'<div class="row">'+btn('editTodo',x.id,'Edit')+btn('deleteTodo',x.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">No tasks on this date.</p>')+'</div>';
}
function journal(){
 const edit=state.journal.find(x=>x.id===editing.journal),items=[...state.journal].sort((a,b)=>b.date.localeCompare(a.date));
 return head('Learning journal','Document what you learned, what broke and how you proved the fix.')+'<section class="card"><h2>'+(edit?'Edit entry':'New journal entry')+'</h2><form id="journal-form" class="form-grid"><label>Date<input type="date" name="date" value="'+esc(edit?.date||journalDate)+'" max="'+today()+'" required></label><label>Title<input name="title" maxlength="200" value="'+esc(edit?.title||'')+'" placeholder="Today’s biggest lesson" required></label><label class="wide">Entry<textarea name="body" maxlength="20000" placeholder="What did I build? What failed? What did I learn?" required>'+esc(edit?.body||'')+'</textarea></label><div class="row"><button class="primary">'+(edit?'Save changes':'Publish private entry')+'</button>'+(edit?btn('cancel','journal','Cancel'):'')+'</div></form></section><section class="card"><h2>All entries · '+items.length+'</h2>'+(items.length?items.map(x=>'<article class="entry"><div class="line"><div><div class="date">'+esc(x.date)+'</div><h3>'+esc(x.title)+'</h3></div><div class="row">'+btn('editJournal',x.id,'Edit')+btn('deleteJournal',x.id,'Delete','small danger')+'</div></div><p>'+esc(x.body)+'</p></article>').join(''):'<p class="empty">No journal entries yet.</p>')+'</section>';
}
function screen(){
 const edit=state.screen.find(x=>x.id===editing.screen),list=state.screen.filter(x=>x.date.startsWith(month+'-')),days=new Set(list.map(x=>x.date)),total=list.reduce((a,x)=>a+x.minutes,0),apps=new Map();
 for(const x of list){const k=x.app.toLowerCase(),a=apps.get(k)||{name:x.app,minutes:0};a.minutes+=x.minutes;apps.set(k,a)}
 const ranked=[...apps.values()].sort((a,b)=>b.minutes-a.minutes||a.name.localeCompare(b.name)),selected=state.screen.filter(x=>x.date===screenDate);
 return head('Screen time','Manually log daily app usage from your phone’s screen-time report. Track attention without surveillance.')+'<section class="card"><h2>'+(edit?'Edit app usage':'Log app usage')+'</h2><form id="screen-form" class="form-grid"><label>Date<input name="date" type="date" value="'+esc(edit?.date||screenDate)+'" max="'+today()+'" required></label><label>App name<input name="app" list="apps" maxlength="80" placeholder="Instagram" value="'+esc(edit?.app||'')+'" required><datalist id="apps"><option>Instagram</option><option>YouTube</option><option>WhatsApp</option><option>X</option><option>Chrome</option><option>Gaming</option></datalist></label><label>Hours<input name="hours" type="number" min="0" max="24" step="1" value="'+(edit?Math.floor(edit.minutes/60):0)+'" required></label><label>Minutes<input name="minutes" type="number" min="0" max="59" step="1" value="'+(edit?edit.minutes%60:0)+'" required></label><div class="row"><button class="primary">'+(edit?'Save changes':'Save daily total')+'</button>'+(edit?btn('cancel','screen','Cancel'):'')+'</div></form><p class="muted">Saving the same app and date replaces its previous total. Log each app separately; overlapping devices can inflate totals.</p></section><section class="card"><div class="toolbar">'+dateInput('month',month,'Overview month','month')+'</div><div class="grid">'+metric('Total screen time',duration(total),month)+metric('Most used app',ranked[0]?.name||'—',ranked[0]?duration(ranked[0].minutes):'No data')+metric('Daily average',duration(days.size?Math.round(total/days.size):0),'Across logged days')+metric('Days logged',days.size,'Manual records')+'</div><h2>App ranking</h2>'+(ranked.length?ranked.map(x=>'<div class="line"><span>'+esc(x.name)+'</span><strong>'+duration(x.minutes)+'</strong></div><div class="appbar"><i style="width:'+percent(x.minutes,ranked[0].minutes)+'%"></i></div>').join(''):'<p class="empty">No screen time logged this month.</p>')+'</section><section class="card"><div class="toolbar">'+dateInput('screenDate',screenDate,'Daily records')+'</div>'+(selected.length?selected.map(x=>'<div class="entry line"><div><strong>'+esc(x.app)+'</strong><div class="date">'+duration(x.minutes)+'</div></div><div class="row">'+btn('editScreen',x.id,'Edit')+btn('deleteScreen',x.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">No app usage on this date.</p>')+'</section>';
}
function settings(){return head('Data & backup','Your journal, tasks and habits are stored in this browser, not in the public repository.')+'<div class="card"><h2>Export your workspace</h2><p>Download a JSON backup of curriculum progress, tasks, journal, screen time and activity. Keep it somewhere private.</p>'+btn('export','','Export JSON','primary')+'</div><div class="card"><h2>Restore from backup</h2><p>Importing replaces all data in this browser after validation and confirmation.</p><label>Bug Hunt backup<input type="file" id="import-file" accept=".json,application/json"></label></div><div class="card"><h2>Reset workspace</h2><p>Clear all local data. This cannot be undone without an exported backup.</p>'+btn('reset','','Reset all data','danger')+'</div><div class="card"><h2>Privacy & limits</h2><p>No login, remote database, device tracking or cloud sync is included. Browser storage is device- and origin-specific and can be cleared by browser settings. Back up regularly. A shared device or another script running on the same origin could access this data.</p></div>'}
const pages={overview,curriculum,today:daily,journal,screen,settings};
function render(){const open=[...root.querySelectorAll('details[open]')].map(x=>x.dataset.project);root.innerHTML=pages[page]();for(const el of root.querySelectorAll('details'))if(open.includes(el.dataset.project))el.open=true;document.getElementById('today-label').textContent=new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});for(const a of document.querySelectorAll('#nav a')){const active=a.dataset.page===page;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
function route(){const name=location.hash.slice(1);page=Object.hasOwn(pages,name)?name:'overview';message('');render()}
function commit(msg){const ok=persist();render();if(ok&&msg)message(msg)}
root.addEventListener('change',async e=>{
 const el=e.target,k=el.dataset.kind,f=el.dataset.field;
 if(k){const key=el.dataset.id;if(k==='topic'&&topicIds.includes(key)){state.topics[key]=el.checked;if(el.checked)activity()}else if(k==='project'&&projectIds.includes(key)){state.projects[key]=el.checked;if(el.checked)activity()}else if(k==='todo'){const x=state.todos.find(x=>x.id===key);if(x){if(el.checked&&!x.done)activity();x.done=el.checked}}commit();return}
 if(f==='section'){sectionFilter=el.value;render()}
 if(f==='taskDate'&&validDate(el.value)){taskDate=el.value;editing.todo=null;render()}
 if(f==='screenDate'&&validDate(el.value)){screenDate=el.value;editing.screen=null;render()}
 if(f==='month'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(el.value)){month=el.value;render()}
 if(el.id==='import-file'&&el.files[0]){try{if(el.files[0].size>20_000_000)throw Error('Backup exceeds 20 MB.');const imported=validate(JSON.parse(await el.files[0].text()));if(confirm('Replace all local workspace data with this backup?')){state=imported;editing={todo:null,journal:null,screen:null};commit('Backup restored.')}}catch(err){message(err.message,true)}finally{el.value=''}}
});
root.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target, data=new FormData(f);const v=k=>String(data.get(k)||'').trim();
 if(f.id==='todo-form'){const title=short(v('title'),300);if(!title)return message('Enter a task.',true);const x=state.todos.find(x=>x.id===editing.todo);if(x)x.title=title;else state.todos.push({id:id(),date:taskDate,title,done:false});editing.todo=null;commit('Task saved.')}
 if(f.id==='journal-form'){const date=v('date'),title=short(v('title'),200),body=short(v('body'),20000);if(!validDate(date)||date>today()||!title||!body)return message('Enter a valid date, title and journal entry.',true);const x=state.journal.find(x=>x.id===editing.journal);if(x)Object.assign(x,{date,title,body});else{state.journal.push({id:id(),date,title,body});activity()}editing.journal=null;journalDate=date;commit('Journal entry saved privately.')}
 if(f.id==='screen-form'){const date=v('date'),app=short(v('app'),80),hours=Number(v('hours')),mins=Number(v('minutes')),minutes=hours*60+mins;if(!validDate(date)||date>today()||!app||!Number.isInteger(hours)||!Number.isInteger(mins)||hours<0||hours>24||mins<0||mins>59||minutes>1440)return message('Enter a valid date, app and duration up to 24 hours.',true);
 const existing=state.screen.find(x=>x.date===date&&x.app.toLowerCase()===app.toLowerCase()&&x.id!==editing.screen),current=state.screen.find(x=>x.id===editing.screen);
 if(existing&&current){state.screen=state.screen.filter(x=>x.id!==current.id);Object.assign(existing,{date,app,minutes})}else if(existing)Object.assign(existing,{app,minutes});else if(current)Object.assign(current,{date,app,minutes});else{state.screen.push({id:id(),date,app,minutes});activity()}
 screenDate=date;month=date.slice(0,7);editing.screen=null;commit('Screen time saved.')}
});
root.addEventListener('click',e=>{
 const b=e.target.closest('button[data-action]');if(!b)return;const a=b.dataset.action,key=b.dataset.id;
 if(a==='cancel'){editing[key]=null;render();return}
 if(a==='editTodo'||a==='editJournal'||a==='editScreen'){const k=a==='editTodo'?'todo':a==='editJournal'?'journal':'screen';editing[k]=key;render();root.querySelector('form')?.scrollIntoView({block:'start'});return}
 if(a.startsWith('delete')){const k=a==='deleteTodo'?'todos':a==='deleteJournal'?'journal':'screen';if(confirm('Delete this record?')){state[k]=state[k].filter(x=>x.id!==key);const editKey=k==='todos'?'todo':k;if(editing[editKey]===key)editing[editKey]=null;commit('Record deleted.')}return}
 if(a==='export'){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='the-bug-hunt-'+today()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return}
 if(a==='reset'&&confirm('Permanently reset all local Bug Hunt data? Export a backup first.')){state=empty();editing={todo:null,journal:null,screen:null};commit('Workspace reset.')}
});
window.addEventListener('hashchange',route);window.addEventListener('storage',e=>{if(e.key===KEY){try{state=e.newValue?validate(JSON.parse(e.newValue)):empty();editing={todo:null,journal:null,screen:null};render();message('Updated from another tab.')}catch(err){message('Could not read changes from another tab.',true)}}});
route();if(initialError)message(initialError,true);
