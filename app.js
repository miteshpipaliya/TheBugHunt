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
const empty=()=>({version:1,topics:{},projects:{},todos:[],journal:[],screen:[],activity:{},life:{habits:[],checks:[],wellness:[],sessions:[],goals:[],expenses:[],timer:null,gym:{},money:[],stopwatch:null}});
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const short=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function validate(raw){
 if(!plain(raw)||raw.version!==1||!plain(raw.topics)||!plain(raw.projects)||!plain(raw.activity)||!Array.isArray(raw.todos)||!Array.isArray(raw.journal)||!Array.isArray(raw.screen))throw Error('Invalid Bug Hunt backup.');
 const out=empty();
 for(const k of topicIds)if(raw.topics[k]===true)out.topics[k]=true;
 for(const k of projectIds)if(raw.projects[k]===true)out.projects[k]=true;
 const seen=new Set();const take=(a,fn)=>{if(a.length>20000)throw Error('Backup too large.');return a.map(x=>{if(!plain(x)||!validDate(x.date)||!short(x.id,120)||seen.has(x.id))throw Error('Invalid or duplicate record.');seen.add(x.id);return fn(x)});};
 out.todos=take(raw.todos,x=>{const title=short(x.title,300);if(!title||typeof x.done!=='boolean')throw Error('Invalid task.');return{id:x.id,date:x.date,title,done:x.done,time:validTime(x.time)?x.time:'',notified:x.notified===true,priority:priority(x.priority)}});
 out.journal=take(raw.journal,x=>{const title=short(x.title,200),body=short(x.body,20000);if(!title||!body)throw Error('Invalid journal.');return{id:x.id,date:x.date,title,body}});
 const appDays=new Set();
 out.screen=take(raw.screen,x=>{const app=short(x.app,80),minutes=x.minutes,k=x.date+'|'+app.toLowerCase();if(!app||!Number.isInteger(minutes)||minutes<0||minutes>1440||appDays.has(k))throw Error('Invalid screen-time record.');appDays.add(k);return{id:x.id,date:x.date,app,minutes}});
 for(const [k,v] of Object.entries(raw.activity)){if(validDate(k)&&Number.isSafeInteger(v)&&v>0)out.activity[k]=Math.min(v,10000)}
 out.life=validateLife(raw.life);return out;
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
const head=(title,sub)=>'<div class="hero"><div class="eyebrow">MITDEV / '+esc(page.toUpperCase())+'</div><h1>'+esc(title)+'</h1><p class="intro">'+esc(sub)+'</p></div>';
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
function settings(){return head('Data & backup','Your learning, daily life, journal and financial records stay in this browser, not in the public repository.')+'<div class="card"><h2>Export your workspace</h2><p>Download a JSON backup of curriculum progress, tasks, journal, screen time, habits, wellbeing, goals, expenses, focus sessions and activity. Keep it somewhere private.</p>'+btn('export','','Export JSON','primary')+'</div><div class="card"><h2>Restore from backup</h2><p>Importing replaces all data in this browser after validation and confirmation.</p><label>Bug Hunt backup<input type="file" id="import-file" accept=".json,application/json"></label></div><div class="card"><h2>Reset workspace</h2><p>Clear all local data. This cannot be undone without an exported backup.</p>'+btn('reset','','Reset all data','danger')+'</div><div class="card"><h2>Privacy & limits</h2><p>No login, remote database, device tracking or cloud sync is included. Browser storage is device- and origin-specific and can be cleared by browser settings. Back up regularly. A shared device or another script running on the same origin could access this data.</p></div>'}
const pages={overview:lifeOverview,curriculum,today:calendarView,journal,settings,routine,focus:focusPlus,goals:goalsPlus,budget:moneyPlus,gym};
function render(){const open=[...root.querySelectorAll('details[open]')].map(x=>x.dataset.project);root.innerHTML=pages[page]();for(const el of root.querySelectorAll('details'))if(open.includes(el.dataset.project))el.open=true;restoreCalendarDialog();document.getElementById('today-label').textContent=new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric'});for(const a of document.querySelectorAll('#nav a')){const active=a.dataset.page===page;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}}
function route(){const name=location.hash.slice(1);page=Object.hasOwn(pages,name)?name:'overview';if(page!=='today')calendarOpen=false;message('');render();tickFocus();tickStopwatch();if(typeof root.animate==='function'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)root.animate([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'})}
function commit(msg){const ok=persist();render();tickFocus();tickStopwatch();if(ok&&msg)message(msg)}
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
 if(f.id==='todo-form'){const title=short(v('title'),300);if(!title)return message('Enter a task.',true);const x=state.todos.find(x=>x.id===editing.todo);const time=v('time'),p=priority(v('priority'));if(time&&!validTime(time))return message('Choose a valid reminder time.',true);if(x){if(x.time!==time)x.notified=false;Object.assign(x,{title,time,priority:p})}else state.todos.push({id:id(),date:taskDate,title,done:false,time,priority:p,notified:false});editing.todo=null;commit('Task saved.')}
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


function validateLife(raw){
 const clean={habits:[],checks:[],wellness:[],sessions:[],goals:[],expenses:[],timer:null,gym:{},money:[],stopwatch:null};
 if(raw===undefined)return clean;if(!plain(raw))throw Error('Invalid life workspace.');
 const arr=(key,fn)=>{if(!Array.isArray(raw[key])||raw[key].length>20000)throw Error('Invalid '+key);const ids=new Set();return raw[key].map(x=>{if(!plain(x)||!short(x.id,120)||ids.has(x.id))throw Error('Invalid record ID');ids.add(x.id);return fn(x)})};
 const str=(x,n)=>{if(!short(x,n))throw Error('Missing record text');return short(x,n)};
 const dt=x=>{if(!validDate(x))throw Error('Invalid date');return x};
 const num=(x,min,max)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max)throw Error('Invalid numeric value');return x};
 clean.habits=arr('habits',x=>({id:x.id,name:str(x.name,100)}));
 const checkKeys=new Set();clean.checks=arr('checks',x=>{const date=dt(x.date),habitId=str(x.habitId,120),k=date+'|'+habitId;if(checkKeys.has(k))throw Error('Duplicate habit check');checkKeys.add(k);return{id:x.id,date,habitId}}).filter(x=>clean.habits.some(h=>h.id===x.habitId));
 const wellnessDays=new Set();clean.wellness=arr('wellness',x=>{const date=dt(x.date);if(wellnessDays.has(date))throw Error('Duplicate daily check-in');wellnessDays.add(date);return{id:x.id,date,sleep:num(x.sleep,0,24),water:num(x.water,0,20),exercise:num(x.exercise,0,1440),mood:num(x.mood,1,5),note:short(x.note,500)}});
 clean.sessions=arr('sessions',x=>({id:x.id,date:dt(x.date),label:str(x.label,100),minutes:num(x.minutes,1,180)}));
 clean.goals=arr('goals',x=>({id:x.id,title:str(x.title,160),deadline:dt(x.deadline),progress:num(x.progress,0,100),priority:priority(x.priority),note:short(x.note,500)}));
 clean.expenses=arr('expenses',x=>({id:x.id,date:dt(x.date),label:str(x.label,120),category:str(x.category,80),amount:num(x.amount,0.01,1e9)}));
 if(raw.timer!==null&&raw.timer!==undefined){const x=raw.timer;if(!plain(x))throw Error('Invalid timer');clean.timer={label:str(x.label,100),minutes:num(x.minutes,1,180),end:num(x.end,1,9e15),remaining:x.remaining==null?null:num(x.remaining,0,10800000),mode:short(x.mode,40)||'Custom',breakMinutes:x.breakMinutes==null?0:num(x.breakMinutes,0,30),isBreak:x.isBreak===true}}
 if(raw.gym!==undefined){if(!plain(raw.gym))throw Error('Invalid gym log');for(const [d,v] of Object.entries(raw.gym))if(validDate(d)&&v===true)clean.gym[d]=true}
 if(raw.money!==undefined)clean.money=arr('money',x=>{if(!['payable','receivable','purchase'].includes(x.kind))throw Error('Invalid money record');return{id:x.id,kind:x.kind,label:str(x.label,120),date:dt(x.date),amount:num(x.amount,.01,1e9),done:x.done===true,note:short(x.note,500)}});
 if(raw.stopwatch!=null){const x=raw.stopwatch;if(!plain(x))throw Error('Invalid stopwatch');clean.stopwatch={elapsed:num(x.elapsed,0,1e15),start:x.start==null?null:num(x.start,1,9e15)}}
 return clean;
}
let lifeDate=today(), budgetMonth=today().slice(0,7),lifeEdit=null,lifeEditType='';
const lifeBtn=(action,key,label,cls='small')=>'<button type="button" class="'+cls+'" data-life="'+action+'" data-key="'+esc(key)+'">'+esc(label)+'</button>';
const lifeDateField=(value,field='lifeDate')=>'<label>Date<input type="date" data-life-field="'+field+'" value="'+esc(value)+'" max="'+today()+'"></label>';
const cash=n=>'₹'+n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const life=()=>state.life;
const habitDone=(h,d)=>life().checks.some(x=>x.habitId===h&&x.date===d);
const dailyFocus=d=>life().sessions.filter(x=>x.date===d).reduce((n,x)=>n+x.minutes,0);
function lifeOverview(){
 const d=today(),h=life().habits.length,hd=life().habits.filter(x=>habitDone(x.id,d)).length,w=life().wellness.find(x=>x.date===d),sc=state.screen.filter(x=>x.date===d).reduce((n,x)=>n+x.minutes,0);
 const upcoming=life().goals.filter(x=>x.progress<100).sort((a,b)=>a.deadline.localeCompare(b.deadline)).slice(0,3);
 const week=Array.from({length:7},(_,i)=>shift(d,i-6));
 const max=Math.max(60,...week.map(dailyFocus));
 return '<section class="welcome"><div><div class="eyebrow">YOUR PERSONAL OPERATING SYSTEM</div><h1>Make today count<span class="accent">.</span></h1><p>One place for your learning, focus, routines and goals.</p><div class="row"><a class="cta" href="#today">Plan my day <span>↗</span></a><a class="secondary-link" href="#focus">Start a focus session →</a></div></div><div class="orbit" aria-hidden="true"><span>m<span class="accent">.</span></span><i></i><b></b></div></section>'+
 '<div class="grid life-metrics">'+metric('Daily habits',hd+' / '+h,'Today’s routine')+metric('Deep work',duration(dailyFocus(d)),'Today’s logged focus')+metric('Sleep',w?w.sleep+'h':'—','Daily check-in')+metric('Gym',life().gym[d]?'Done':'Not logged','Today’s workout')+'</div>'+
 '<div class="split"><section class="card"><div class="line"><h2>Focus this week</h2><a class="accent" href="#focus">View →</a></div><div class="weekchart">'+week.map(day=>'<div><small>'+duration(dailyFocus(day))+'</small><div class="week-track"><i style="height:'+Math.round(dailyFocus(day)/max*100)+'%"></i></div><small>'+new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})+'</small></div>').join('')+'</div></section><section class="card"><div class="line"><h2>Goals in motion</h2><a class="accent" href="#goals">View →</a></div>'+(upcoming.length?upcoming.map(g=>'<div class="line"><strong>'+esc(g.title)+'</strong><small>'+g.progress+'%</small></div>'+bar(g.progress,100)).join(''):'<p class="empty">Set a goal worth working toward.</p>')+'</section></div>'+
 overview().replace(/^<div class="hero">[\s\S]*?<\/p><\/div>/,'');
}
function routine(){
 const w=life().wellness.find(x=>x.date===lifeDate),edit=lifeEditType==='habit'?life().habits.find(x=>x.id===lifeEdit):null,done=life().habits.filter(x=>habitDone(x.id,lifeDate)).length;
 return head('Daily routine','Build habits that support a sustainable day. Your entries are private and optional.')+
 '<section class="card"><div class="toolbar">'+lifeDateField(lifeDate)+'</div><div class="line"><h2>Habit checklist</h2><span class="tag">'+done+'/'+life().habits.length+'</span></div>'+bar(done,life().habits.length)+
 '<form id="habit-form" class="form-grid"><label class="wide">Habit<input name="name" maxlength="100" required value="'+esc(edit?.name||'')+'" placeholder="Read, exercise, study…"></label><div class="row"><button class="primary">'+(edit?'Save habit':'Add recurring habit')+'</button>'+(edit?lifeBtn('cancel','','Cancel'):'')+'</div></form>'+
 (life().habits.length?life().habits.map(h=>'<div class="entry line"><label class="check"><input type="checkbox" data-habit="'+esc(h.id)+'" '+(habitDone(h.id,lifeDate)?'checked':'')+'><span>'+esc(h.name)+'</span></label><div class="row">'+lifeBtn('editHabit',h.id,'Edit')+lifeBtn('removeHabit',h.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">Add your first recurring habit.</p>')+'</section>'+
 '<section class="card"><h2>Daily wellbeing check-in</h2><form id="wellness-form" class="form-grid"><label>Sleep (hours)<input type="number" name="sleep" min="0" max="24" step="0.25" required value="'+(w?.sleep??'')+'"></label><label>Water (glasses)<input type="number" name="water" min="0" max="20" step="1" required value="'+(w?.water??'')+'"></label><label>Movement (minutes)<input type="number" name="exercise" min="0" max="1440" step="1" required value="'+(w?.exercise??'')+'"></label><label>Mood<select name="mood">'+[1,2,3,4,5].map(n=>'<option value="'+n+'" '+((w?.mood??3)===n?'selected':'')+'>'+['','Very low','Low','Okay','Good','Great'][n]+'</option>').join('')+'</select></label><label class="wide">Reflection (optional)<textarea name="note" maxlength="500">'+esc(w?.note||'')+'</textarea></label><div class="row"><button class="primary">Save check-in</button>'+(w?lifeBtn('removeWellness',w.id,'Delete check-in','small danger'):'')+'</div></form></section>';
}
function focus(){
 const t=life().timer, sessions=[...life().sessions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,50);
 return head('Focus studio','Give one task your full attention. Start a timer or log completed deep work.')+
 '<section class="card focus-card"><div class="eyebrow">DISTRACTION-FREE SESSION</div><div class="timer-digits" id="focus-clock">'+(t?'--:--':'25:00')+'</div><p id="focus-caption">'+(t?esc(t.label):'Ready when you are.')+'</p>'+
 (t?'<div class="row center">'+lifeBtn('finishTimer','','Log completed session','primary')+lifeBtn('cancelTimer','','Cancel timer')+'</div><p class="muted">You can log the session once the timer ends.</p>':'<form id="timer-form" class="form-grid"><label>Focus task<input name="label" maxlength="100" required placeholder="Build a FastAPI endpoint"></label><label>Minutes<input name="minutes" type="number" min="1" max="180" step="1" value="25" required></label><button class="primary wide">Start focus session</button></form>')+'</section>'+
 '<div class="grid">'+metric('Today',duration(dailyFocus(today())),'Logged focus')+metric('Last 7 days',duration(Array.from({length:7},(_,i)=>dailyFocus(shift(today(),-i))).reduce((a,b)=>a+b,0)),'Deep work')+metric('Sessions',life().sessions.length,'All recorded sessions')+'</div>'+
 '<section class="card"><h2>Log completed work</h2><form id="session-form" class="form-grid"><label>Task<input name="label" maxlength="100" required></label><label>Minutes<input type="number" name="minutes" min="1" max="180" step="1" required></label><label>Date<input name="date" type="date" value="'+today()+'" max="'+today()+'" required></label><div class="row"><button class="primary">Add session</button></div></form></section><section class="card"><h2>Recent sessions</h2>'+(sessions.length?sessions.map(x=>'<div class="entry line"><div><strong>'+esc(x.label)+'</strong><div class="date">'+x.date+' · '+duration(x.minutes)+'</div></div>'+lifeBtn('removeSession',x.id,'Delete','small danger')+'</div>').join(''):'<p class="empty">No focus sessions yet.</p>')+'</section>';
}
function goals(){
 const e=lifeEditType==='goal'?life().goals.find(x=>x.id===lifeEdit):null;
 return head('Goals & milestones','Turn your ambitions into measurable outcomes.')+'<section class="card"><h2>'+(e?'Edit goal':'New goal')+'</h2><form id="goal-form" class="form-grid"><label class="wide">Goal<input name="title" maxlength="160" required value="'+esc(e?.title||'')+'" placeholder="Finish the first Python project"></label><label>Target date<input type="date" name="deadline" required value="'+esc(e?.deadline||today())+'"></label><label>Progress (%)<input name="progress" type="number" min="0" max="100" step="1" required value="'+(e?.progress??0)+'"></label><div class="row"><button class="primary">Save goal</button>'+(e?lifeBtn('cancel','','Cancel'):'')+'</div></form></section><section class="card"><h2>All goals</h2>'+(life().goals.length?life().goals.map(g=>'<div class="entry"><div class="line"><strong>'+esc(g.title)+'</strong><span class="tag">'+g.progress+'%</span></div><small>Target: '+g.deadline+(g.progress===100?' · Complete':'')+'</small>'+bar(g.progress,100)+'<div class="row">'+lifeBtn('editGoal',g.id,'Edit')+lifeBtn('completeGoal',g.id,'Mark complete')+lifeBtn('removeGoal',g.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">No goals yet.</p>')+'</section>';
}
function budget(){
 const e=lifeEditType==='expense'?life().expenses.find(x=>x.id===lifeEdit):null,items=life().expenses.filter(x=>x.date.startsWith(budgetMonth+'-')).sort((a,b)=>b.date.localeCompare(a.date)),total=items.reduce((n,x)=>n+Math.round(x.amount*100),0)/100,groups=new Map();for(const x of items)groups.set(x.category,(groups.get(x.category)||0)+Math.round(x.amount*100));
 return head('Expense ledger','Keep track of everyday spending in rupees.')+'<section class="card"><h2>'+(e?'Edit expense':'Record expense')+'</h2><form id="expense-form" class="form-grid"><label>Description<input name="label" maxlength="120" required value="'+esc(e?.label||'')+'"></label><label>Category<input name="category" maxlength="80" required list="expense-cats" value="'+esc(e?.category||'')+'"><datalist id="expense-cats"><option>Food</option><option>Travel</option><option>Education</option><option>Entertainment</option><option>Other</option></datalist></label><label>Amount (₹)<input name="amount" type="number" min="0.01" max="1000000000" step="0.01" required value="'+(e?.amount??'')+'"></label><label>Date<input name="date" type="date" max="'+today()+'" required value="'+esc(e?.date||today())+'"></label><div class="row"><button class="primary">Save expense</button>'+(e?lifeBtn('cancel','','Cancel'):'')+'</div></form></section><section class="card"><div class="toolbar"><label>Month<input type="month" data-life-field="budgetMonth" value="'+esc(budgetMonth)+'"></label></div><div class="metric accent">'+cash(total)+'</div><p class="muted">Total recorded expenses this month</p>'+[...groups].sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="line"><span>'+esc(k)+'</span><strong>'+cash(v/100)+'</strong></div>'+bar(v,Math.round(total*100))).join('')+'</section><section class="card"><h2>Transactions</h2>'+(items.length?items.map(x=>'<div class="entry line"><div><strong>'+esc(x.label)+'</strong><div class="date">'+x.date+' · '+esc(x.category)+'</div></div><div class="row"><strong>'+cash(x.amount)+'</strong>'+lifeBtn('editExpense',x.id,'Edit')+lifeBtn('removeExpense',x.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">No expenses this month.</p>')+'</section>';
}
root.addEventListener('change',e=>{
 const x=e.target;if(x.dataset.lifeField==='lifeDate'&&validDate(x.value)&&x.value<=today()){lifeDate=x.value;render()}
 if(x.dataset.lifeField==='budgetMonth'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x.value)){budgetMonth=x.value;render()}
 if(x.dataset.habit&&life().habits.some(h=>h.id===x.dataset.habit)){const key=x.dataset.habit;life().checks=life().checks.filter(c=>!(c.habitId===key&&c.date===lifeDate));if(x.checked)life().checks.push({id:id(),habitId:key,date:lifeDate});commit('Routine updated.')}
});
root.addEventListener('submit',e=>{
 const f=e.target;if(!['habit-form','wellness-form','timer-form','session-form','goal-form','expense-form'].includes(f.id))return;e.preventDefault();
 const data=new FormData(f),v=k=>String(data.get(k)??'').trim(),n=(k,min,max)=>{const x=Number(v(k));if(!v(k)||!Number.isFinite(x)||x<min||x>max)throw Error('Check '+k+' value.');return x},dt=k=>{const d=v(k);if(!validDate(d))throw Error('Choose a valid date.');return d},txt=(k,max)=>{const x=short(v(k),max);if(!x)throw Error('Enter '+k+'.');return x};
 try{
 if(f.id==='habit-form'){const name=txt('name',100),old=lifeEditType==='habit'&&life().habits.find(x=>x.id===lifeEdit);if(old)old.name=name;else life().habits.push({id:id(),name})}
 if(f.id==='wellness-form'){const w={date:lifeDate,sleep:n('sleep',0,24),water:n('water',0,20),exercise:n('exercise',0,1440),mood:n('mood',1,5),note:short(v('note'),500)},old=life().wellness.find(x=>x.date===lifeDate);if(old)Object.assign(old,w);else life().wellness.push({id:id(),...w})}
 if(f.id==='timer-form'){if(life().timer)throw Error('A session is already running.');const minutes=n('minutes',1,180);if(!Number.isInteger(minutes))throw Error('Use whole minutes.');life().timer={label:txt('label',100),minutes,end:Date.now()+minutes*60000,remaining:null,mode:short(v('mode'),40)||'Custom',breakMinutes:techniques[v('mode')]?.[1]||0,isBreak:false}}
 if(f.id==='session-form'){const date=dt('date');if(date>today())throw Error('Choose today or an earlier date.');life().sessions.push({id:id(),date,label:txt('label',100),minutes:n('minutes',1,180)})}
 if(f.id==='goal-form'){const g={title:txt('title',160),deadline:dt('deadline'),progress:n('progress',0,100),priority:priority(v('priority')),note:short(v('note'),500)},old=lifeEditType==='goal'&&life().goals.find(x=>x.id===lifeEdit);if(old)Object.assign(old,g);else life().goals.push({id:id(),...g})}
 if(f.id==='expense-form'){const date=dt('date');if(date>today())throw Error('Choose today or an earlier date.');const g={date,label:txt('label',120),category:txt('category',80),amount:Math.round(n('amount',0.01,1e9)*100)/100},old=lifeEditType==='expense'&&life().expenses.find(x=>x.id===lifeEdit);if(old)Object.assign(old,g);else life().expenses.push({id:id(),...g});budgetMonth=date.slice(0,7)}
 lifeEdit=null;lifeEditType='';commit('Saved to your workspace.');tickFocus();
 }catch(err){message(err.message,true)}
});
root.addEventListener('click',e=>{
 const b=e.target.closest('button[data-life]');if(!b)return;const a=b.dataset.life,k=b.dataset.key;
 if(a==='cancel'){lifeEdit=null;lifeEditType='';render();return}
 const editMap={editHabit:'habit',editGoal:'goal',editExpense:'expense'};if(editMap[a]){lifeEdit=k;lifeEditType=editMap[a];render();root.querySelector('form')?.scrollIntoView({block:'start',behavior:'smooth'});return}
 const del={removeHabit:'habits',removeWellness:'wellness',removeSession:'sessions',removeGoal:'goals',removeExpense:'expenses'};
 if(del[a]){if(!confirm('Delete this record?'))return;life()[del[a]]=life()[del[a]].filter(x=>x.id!==k);if(a==='removeHabit')life().checks=life().checks.filter(x=>x.habitId!==k);lifeEdit=null;lifeEditType='';commit('Deleted.');return}
 if(a==='completeGoal'){const x=life().goals.find(x=>x.id===k);if(x)x.progress=100;commit('Goal complete.');return}
 if(a==='cancelTimer'){if(confirm('Cancel this focus session without logging it?')){life().timer=null;commit('Session cancelled.')}return}
 if(a==='finishTimer'){const t=life().timer;if(!t)return;if(t.remaining!=null||Date.now()<t.end)return message('Finish the timer before logging the session.',true);if(!t.isBreak)life().sessions.push({id:id(),date:today(),label:t.label,minutes:t.minutes});life().timer=!t.isBreak&&t.breakMinutes?{label:'Rest and recharge',minutes:t.breakMinutes,end:Date.now()+t.breakMinutes*60000,remaining:null,mode:t.mode,breakMinutes:0,isBreak:true}:null;commit(t.isBreak?'Break finished.':'Focus session logged.')}
});
function tickFocus(){const el=document.getElementById('focus-clock'),t=life().timer;if(!el||!t)return;const sec=Math.max(0,Math.ceil((t.remaining??(t.end-Date.now()))/1000));el.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');const cap=document.getElementById('focus-caption');if(!sec&&cap)cap.textContent=t.isBreak?'Break finished. End your break.':'Session finished. Log your completed work.'}
if(typeof setInterval==='function'&&typeof document.createElement==='function')setInterval(tickFocus,1000);


function priority(x){return ['High','Medium','Low'].includes(x)?x:'Medium'}
function validTime(x){return typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x)}
const techniques={'Pomodoro': [25,5],'Long Pomodoro':[50,10],'52/17':[52,17],'90-minute deep work':[90,15],'Custom':[25,0]};
let calendarMonth=today().slice(0,7),calendarOpen=false,gymDate=today(),moneyEdit=null;
function monthShift(m,n){const [y,k]=m.split('-').map(Number);return dateKey(new Date(y,k-1+n,1,12)).slice(0,7)}
function monthCells(m){const [y,k]=m.split('-').map(Number),first=new Date(y,k-1,1,12),days=new Date(y,k,0,12).getDate(),out=Array(first.getDay()).fill(null);for(let i=1;i<=days;i++)out.push(m+'-'+String(i).padStart(2,'0'));while(out.length%7)out.push(null);return out}
const longDate=d=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const monthLabel=m=>new Date(m+'-01T12:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const extraBtn=(a,k,label,cls='small')=>'<button type="button" class="'+cls+'" data-extra="'+a+'" data-key="'+esc(k)+'">'+esc(label)+'</button>';
const priorityOptions=p=>['High','Medium','Low'].map(x=>'<option '+(x===priority(p)?'selected':'')+'>'+x+'</option>').join('');
function calendarView(){
 const items=state.todos.filter(x=>x.date===taskDate),edit=state.todos.find(x=>x.id===editing.todo),cells=monthCells(calendarMonth),todayKey=today();
 const monthTasks=state.todos.filter(x=>x.date.startsWith(calendarMonth+'-')),pending=monthTasks.filter(x=>!x.done).length;
 let html=head('Calendar & planner','Select any date to plan your tasks, priorities and reminders.')+'<div class="grid">'+metric('This month',monthTasks.length,'Scheduled tasks')+metric('Completed',monthTasks.length-pending,'This month')+metric('Pending',pending,'This month')+'</div><section class="card"><div class="line calendar-head"><div><div class="eyebrow">MONTHLY PLANNER</div><h2>'+monthLabel(calendarMonth)+'</h2></div><div class="row">'+extraBtn('month','-1','‹')+'<label class="month-jump">Jump to month<input aria-label="Jump to month" type="month" data-extra-field="calendarMonth" value="'+calendarMonth+'"></label>'+extraBtn('calendarToday','','Today')+extraBtn('month','1','›')+'</div></div><div class="calendar-grid">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<div class="cal-weekday">'+x+'</div>').join('');
 for(const d of cells){if(!d){html+='<div class="cal-blank"></div>';continue}const a=state.todos.filter(x=>x.date===d),n=a.filter(x=>x.done).length;html+='<button class="cal-day '+(d===todayKey?'cal-today':'')+'" type="button" data-extra="openDay" data-key="'+d+'" aria-label="'+longDate(d)+', '+a.length+' tasks"><span class="cal-number">'+Number(d.slice(-2))+'</span>'+(a.length?'<span class="cal-task">'+n+'/'+a.length+' done</span>'+a.slice(0,2).map(x=>'<span class="cal-preview '+(x.done?'cal-done':'')+'">'+esc(x.title)+'</span>').join('')+(a.length>2?'<small>+'+(a.length-2)+' more</small>':''):'')+'</button>'}
 html+='</div></section><section class="card"><div class="line"><h2>Task reminders</h2>'+extraBtn('notify','','Enable browser notifications')+'</div><p class="muted">Set an optional reminder time when adding a task. Due reminders are checked while mitdev is open, including on return to the app. Background delivery when the browser is closed is not supported.</p><div id="reminder-list" role="status">'+state.todos.filter(x=>x.date===todayKey&&!x.done&&validTime(x.time)).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>'<div class="entry line"><span>'+esc(x.title)+'</span><small>'+esc(x.time)+(x.notified?' · Reminder due':'')+'</small></div>').join('')+'</div></section>';
 html+='<dialog id="day-dialog" aria-labelledby="day-title"><div class="line"><div><div class="eyebrow">DAY PLAN</div><h2 id="day-title">'+longDate(taskDate)+'</h2></div>'+extraBtn('closeDay','','Close ×')+'</div><form id="todo-form" class="form-grid"><label class="wide">Task<input name="title" maxlength="300" required value="'+esc(edit?.title||'')+'" placeholder="What needs to get done?"></label><label>Priority<select name="priority">'+priorityOptions(edit?.priority)+'</select></label><label>Reminder time (optional)<input name="time" type="time" value="'+esc(edit?.time||'')+'"></label><div class="row"><button class="primary">'+(edit?'Save changes':'Add task')+'</button>'+(edit?btn('cancel','todo','Cancel'):'')+'</div></form><div class="line"><h3>Checklist</h3><small>'+items.filter(x=>x.done).length+'/'+items.length+'</small></div>'+bar(items.filter(x=>x.done).length,items.length)+(items.length?items.map(x=>'<div class="entry"><div class="line">'+check('todo',x.id,x.title,x.done)+'<div class="row">'+btn('editTodo',x.id,'Edit')+btn('deleteTodo',x.id,'Delete','small danger')+'</div></div><small>'+esc(priority(x.priority))+' priority'+(x.time?' · '+esc(x.time):'')+'</small></div>').join(''):'<p class="empty">No tasks on this date.</p>')+'</dialog>';
 return html;
}
function restoreCalendarDialog(){
 if(page!=='today'||!calendarOpen)return;const dlg=document.getElementById('day-dialog');if(!dlg||typeof dlg.showModal!=='function')return;if(!dlg.open)dlg.showModal();dlg.addEventListener('cancel',()=>{calendarOpen=false;editing.todo=null},{once:true});
}
function reminders(){
 const now=new Date(),d=dateKey(now),time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 const due=state.todos.filter(x=>!x.done&&x.date===d&&validTime(x.time)&&x.time<=time&&!x.notified);
 if(!due.length)return;
 for(const x of due){x.notified=true;try{if(typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification('mitdev · Task reminder',{body:x.title,tag:'mitdev-'+x.id})}catch{}}
 persist();message('Due today: '+due.map(x=>x.title).join(' · '));const list=document.getElementById('reminder-list');if(list&&typeof list.innerHTML==='string')list.innerHTML=state.todos.filter(x=>x.date===d&&!x.done&&validTime(x.time)).sort((a,b)=>a.time.localeCompare(b.time)).map(x=>'<div class="entry line"><span>'+esc(x.title)+'</span><small>'+esc(x.time)+(x.notified?' · Reminder due':'')+'</small></div>').join('');
}
function gymStats(){
 const dates=Object.keys(life().gym).filter(d=>life().gym[d]&&d<=today()).sort();let longest=0,run=0,prev='';for(const d of dates){run=prev&&shift(prev,1)===d?run+1:1;longest=Math.max(longest,run);prev=d}
 let d=today(),current=0;if(!life().gym[d])d=shift(d,-1);while(life().gym[d]){current++;d=shift(d,-1)}return{current,longest,total:dates.length};
}
function gym(){
 const s=gymStats(),end=today(),start=shift(end,-364),offset=(new Date(start+'T12:00:00').getDay()+6)%7;
 let heat='<div class="heat-scroll"><div class="heat gym-heat">';for(let i=0;i<offset;i++)heat+='<span class="cell blank"></span>';for(let i=0;i<365;i++){const d=shift(start,i);heat+='<button type="button" class="cell" data-level="'+(life().gym[d]?4:0)+'" data-extra="gymDate" data-key="'+d+'" title="'+longDate(d)+' · '+(life().gym[d]?'Gym completed':'Not logged')+'" aria-label="'+longDate(d)+'"></button>'}heat+='</div></div>';
 const history=Array.from({length:14},(_,i)=>shift(end,-i));
 return head('Gym tracker','A separate workout record and streak. Rest days are allowed; track consistency at your own pace.')+'<div class="grid">'+metric('Current streak',s.current+' days','Consecutive workout days')+metric('Best streak',s.longest+' days','Personal record')+metric('Gym visits',s.total,'All recorded dates')+metric('This month',Object.keys(life().gym).filter(d=>d.startsWith(end.slice(0,7))&&life().gym[d]).length,'Workout days')+'</div><section class="card"><h2>Workout activity · last 365 days</h2>'+heat+'<div class="legend">Not logged <i class="cell"></i><i class="cell" data-level="4"></i> Gym completed</div></section><section class="card"><div class="toolbar"><label>Workout date<input type="date" data-extra-field="gymDate" max="'+end+'" value="'+gymDate+'"></label></div><h2>'+longDate(gymDate)+'</h2><label class="check"><input type="checkbox" data-gym="'+gymDate+'" '+(life().gym[gymDate]?'checked':'')+'><span>Hit gym today</span></label></section><section class="card"><h2>Recent days</h2>'+history.map(d=>'<div class="entry line"><div><strong>'+longDate(d)+'</strong></div><label class="check"><input type="checkbox" data-gym="'+d+'" '+(life().gym[d]?'checked':'')+'><span>Hit gym</span></label></div>').join('')+'</section>';
}
function focusPlus(){
 let html=focus();const t=life().timer,sw=life().stopwatch;
 html=html.replace('<label>Minutes<input name="minutes"','<label>Study technique<select name="mode" data-extra-field="technique">'+Object.entries(techniques).map(([k,v])=>'<option>'+esc(k)+'</option>').join('')+'</select></label><label>Minutes<input name="minutes"');
 if(t)html=html.replace(lifeBtn('finishTimer','','Log completed session','primary'),lifeBtn('finishTimer','',t.isBreak?'End break':'Log completed session','primary')+extraBtn('pauseTimer','',t.remaining==null?'Pause':'Resume')+extraBtn('restartTimer','','Restart'));
 const methods='<section class="card"><h2>Study techniques</h2><div class="tech-grid">'+Object.entries(techniques).map(([k,v])=>'<div class="method"><strong>'+esc(k)+'</strong><p>'+v[0]+' min focus'+(v[1]?' · '+v[1]+' min break':' · choose your duration')+'</p>'+extraBtn('preset',k,'Use technique')+'</div>').join('')+'<div class="method"><strong>Active recall / Feynman</strong><p>Explain without notes, identify gaps, then retry.</p></div><div class="method"><strong>Time blocking / spaced repetition</strong><p>Schedule study blocks and later review in Calendar.</p></div></div></section>';
 const stopwatch='<section class="card focus-card"><div class="eyebrow">STOPWATCH / ELAPSED TIME</div><div id="stopwatch-clock" class="timer-digits">00:00:00</div><div class="row center">'+extraBtn('stopwatchToggle','',sw?.start?'Pause':'Start','primary')+extraBtn('stopwatchReset','','Reset')+extraBtn('stopwatchLog','','Log elapsed focus')+'</div></section>';
 return html+methods+stopwatch;
}
function goalsPlus(){
 const e=lifeEditType==='goal'?life().goals.find(x=>x.id===lifeEdit):null;
 let html=goals().replace('<label>Progress (%)','<label>Priority<select name="priority">'+priorityOptions(e?.priority)+'</select></label><label class="wide">Plan / milestones<textarea name="note" maxlength="500">'+esc(e?.note||'')+'</textarea></label><label>Progress (%)');
 const order={High:0,Medium:1,Low:2},list=[...life().goals].sort((a,b)=>(a.progress===100)-(b.progress===100)||order[priority(a.priority)]-order[priority(b.priority)]||a.deadline.localeCompare(b.deadline));
 const index=html.indexOf('<section class="card"><h2>All goals');
 return html.slice(0,index)+'<section class="card"><h2>Goals · priority order</h2>'+(list.length?list.map(g=>'<div class="entry"><div class="line"><strong>'+esc(g.title)+'</strong><span class="tag">'+priority(g.priority)+' · '+g.progress+'%</span></div><small>Due '+longDate(g.deadline)+(g.progress===100?' · Complete':g.deadline<today()?' · Overdue':g.deadline===today()?' · Due today':'')+'</small>'+(g.note?'<p>'+esc(g.note)+'</p>':'')+bar(g.progress,100)+'<div class="row">'+lifeBtn('editGoal',g.id,'Edit')+lifeBtn('completeGoal',g.id,'Mark complete')+lifeBtn('removeGoal',g.id,'Delete','small danger')+'</div></div>').join(''):'<p class="empty">No goals yet.</p>')+'</section>';
}
function moneyPlus(){
 const e=life().money.find(x=>x.id===moneyEdit),m=today().slice(0,7),next=monthShift(m,1),sum=(k,mo)=>life().money.filter(x=>x.kind===k&&!x.done&&(!mo||x.date.startsWith(mo+'-'))).reduce((n,x)=>n+Math.round(x.amount*100),0)/100;
 const group=(kind,title,filter=()=>true)=>'<section class="card"><h2>'+title+'</h2>'+(life().money.filter(x=>x.kind===kind&&filter(x)).sort((a,b)=>a.date.localeCompare(b.date)).map(x=>'<div class="entry line"><div><strong>'+esc(x.label)+'</strong><div class="date">'+x.date+' · '+(x.done?'Settled / purchased':'Pending')+'</div>'+(x.note?'<small>'+esc(x.note)+'</small>':'')+'</div><div class="row"><strong>'+cash(x.amount)+'</strong>'+extraBtn('moneyDone',x.id,x.done?'Reopen':'Mark done')+extraBtn('moneyEdit',x.id,'Edit')+extraBtn('moneyDelete',x.id,'Delete','small danger')+'</div></div>').join('')||'<p class="empty">No entries yet.</p>')+'</section>';
 return head('Money workspace','Track spending, money owed and planned purchases without mixing them together.')+'<div class="grid">'+metric('I owe',cash(sum('payable')),'Outstanding')+metric('Owed to me',cash(sum('receivable')),'Outstanding')+metric('Buy this month',cash(sum('purchase',m)),monthLabel(m))+metric('Buy next month',cash(sum('purchase',next)),monthLabel(next))+'</div><section class="card"><h2>'+(e?'Edit money record':'Add money record')+'</h2><form id="money-form" class="form-grid"><label>Type<select name="kind">'+[['payable','I owe someone'],['receivable','Someone owes me'],['purchase','Planned purchase']].map(([k,v])=>'<option value="'+k+'" '+((e?.kind||'payable')===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Person or item<input name="label" maxlength="120" required value="'+esc(e?.label||'')+'"></label><label>Amount (₹)<input name="amount" type="number" min=".01" max="1000000000" step=".01" required value="'+(e?.amount??'')+'"></label><label>Due / purchase date<input name="date" type="date" required value="'+(e?.date||today())+'"></label><label class="wide">Notes<input name="note" maxlength="500" value="'+esc(e?.note||'')+'"></label><div class="row"><button class="primary">Save record</button>'+(e?extraBtn('moneyCancel','','Cancel'):'')+'</div></form></section>'+group('payable','Money I need to give')+group('receivable','Money I will receive')+group('purchase','Buy this month · '+monthLabel(m),x=>x.date.startsWith(m+'-'))+group('purchase','Buy next month · '+monthLabel(next),x=>x.date.startsWith(next+'-'))+group('purchase','Other planned purchases',x=>!x.date.startsWith(m+'-')&&!x.date.startsWith(next+'-'))+budget().replace(/^<div class="hero">[\s\S]*?<\/p><\/div>/,'');
}
function tickStopwatch(){const sw=life().stopwatch,el=document.getElementById('stopwatch-clock');if(!el)return;const n=Math.floor(((sw?.elapsed||0)+(sw?.start?Math.max(0,Date.now()-sw.start):0))/1000);el.textContent=[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')}
root.addEventListener('change',e=>{
 const x=e.target,f=x.dataset.extraField;if(f==='calendarMonth'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x.value)){calendarMonth=x.value;render()}if(f==='gymDate'&&validDate(x.value)&&x.value<=today()){gymDate=x.value;render()}if(x.dataset.gym&&validDate(x.dataset.gym)&&x.dataset.gym<=today()){if(x.checked)life().gym[x.dataset.gym]=true;else delete life().gym[x.dataset.gym];commit('Gym log updated.')}
 if(f==='technique'){const input=root.querySelector('#timer-form input[name="minutes"]');if(input&&techniques[x.value])input.value=techniques[x.value][0]}
});
root.addEventListener('submit',e=>{
 if(e.target.id!=='money-form')return;e.preventDefault();const f=new FormData(e.target),kind=String(f.get('kind')),label=short(f.get('label'),120),date=String(f.get('date')),amount=Math.round(Number(f.get('amount'))*100)/100,note=short(f.get('note'),500);
 if(!['payable','receivable','purchase'].includes(kind)||!label||!validDate(date)||!Number.isFinite(amount)||amount<.01||amount>1e9)return message('Check money record values.',true);
 const old=life().money.find(x=>x.id===moneyEdit);if(old)Object.assign(old,{kind,label,date,amount,note});else life().money.push({id:id(),kind,label,date,amount,note,done:false});moneyEdit=null;commit('Money record saved.');
});
root.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-extra]');if(!b)return;const a=b.dataset.extra,k=b.dataset.key;
 if(a==='month'){calendarMonth=monthShift(calendarMonth,Number(k));render()}
 if(a==='calendarToday'){calendarMonth=today().slice(0,7);taskDate=today();render()}
 if(a==='openDay'&&validDate(k)){taskDate=k;editing.todo=null;calendarOpen=true;render()}
 if(a==='closeDay'){calendarOpen=false;editing.todo=null;render()}
 if(a==='notify'){if(typeof Notification==='undefined')return message('Browser notifications are unavailable here. In-app reminders still work.',true);try{const p=await Notification.requestPermission();message(p==='granted'?'Browser notifications enabled. Keep mitdev open for reminders.':'Permission not granted. In-app reminders still work.');reminders()}catch{message('Notifications unavailable. In-app reminders still work.',true)}}
 if(a==='gymDate'&&validDate(k)&&k<=today()){gymDate=k;render()}
 if(a==='preset'){if(life().timer)return message('Finish or cancel the active session first.',true);const sel=root.querySelector('#timer-form select[name="mode"]'),inp=root.querySelector('#timer-form input[name="minutes"]');if(sel&&inp&&techniques[k]){sel.value=k;inp.value=techniques[k][0];inp.scrollIntoView({block:'center',behavior:'smooth'})}}
 if(a==='pauseTimer'&&life().timer){const t=life().timer;if(t.remaining==null)t.remaining=Math.max(0,t.end-Date.now());else{t.end=Date.now()+t.remaining;t.remaining=null}commit()}
 if(a==='restartTimer'&&life().timer){const t=life().timer;t.remaining=null;t.end=Date.now()+t.minutes*60000;commit()}
 if(a==='stopwatchToggle'){const sw=life().stopwatch||{elapsed:0,start:null};if(sw.start){sw.elapsed+=Math.max(0,Date.now()-sw.start);sw.start=null}else sw.start=Date.now();life().stopwatch=sw;commit();tickStopwatch()}
 if(a==='stopwatchReset'){life().stopwatch=null;commit();tickStopwatch()}
 if(a==='stopwatchLog'){const sw=life().stopwatch;if(!sw)return message('Start the stopwatch first.',true);const mins=Math.floor((sw.elapsed+(sw.start?Math.max(0,Date.now()-sw.start):0))/60000);if(mins<1||mins>180)return message('Log between 1 and 180 minutes per session.',true);life().sessions.push({id:id(),date:today(),label:'Stopwatch focus',minutes:mins});life().stopwatch=null;commit('Elapsed focus logged.')}
 if(a==='moneyEdit'){moneyEdit=k;render();root.querySelector('#money-form')?.scrollIntoView({block:'start',behavior:'smooth'})}
 if(a==='moneyCancel'){moneyEdit=null;render()}
 if(a==='moneyDone'){const x=life().money.find(x=>x.id===k);if(x)x.done=!x.done;commit()}
 if(a==='moneyDelete'&&confirm('Delete this money record?')){life().money=life().money.filter(x=>x.id!==k);moneyEdit=null;commit('Deleted.')}
});
if(typeof document.createElement==='function'){setInterval(()=>{tickStopwatch();reminders()},1000);window.addEventListener('focus',reminders)}
route();if(initialError)message(initialError,true);tickFocus();tickStopwatch();
