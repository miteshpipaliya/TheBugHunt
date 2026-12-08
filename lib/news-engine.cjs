'use strict';
const DAY=86400000;
const category=(title,tags='',hint='')=>{
 const s=(title+' '+tags).toLowerCase();
 if(hint==='India'||/\b(india|indian|bengaluru|bangalore|mumbai|delhi|gujarat)\b/.test(s))return 'India';
 if(/\b(startup|startups|funding|venture|founder|acquisition|raises|seed round|series [abc])\b/.test(s))return 'Startups';
 if(/\b(cybersecurity|security|vulnerability|malware|ransomware|breach|cve|zero-day|cyberattack|exploit)\b/.test(s))return 'Security';
 if(/\b(ai|llm|llms|machine learning|deep learning|gpt|claude|gemini|agentic|openai|anthropic|cohere|speech recognition|coding agents|artificial intelligence)\b/.test(s)||hint==='AI')return 'AI';
 if(/\b(chip|chips|semiconductor|robot|robotics|drone|drones|hardware|gpu|electronics|quantum|nvidia|processor)\b/.test(s))return 'Hardware';
 if(/\b(programming|developer|github|python|javascript|linux|open.source|software|coding|rust|framework|api|vibecoding|vibe.coding|ui component)\b/.test(s)||hint==='Coding')return 'Coding';
 return 'Technology';
};
function httpsUrl(value){try{const u=new URL(String(value));return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
function imageUrl(value){const u=httpsUrl(value);if(!u)return '';const h=new URL(u).hostname;return (h==='techcrunch.com'||h.endsWith('.techcrunch.com')||h==='techcrunch.wpcomstaging.com'||h.endsWith('.wp.com'))?u:''}
function plainText(x,n=240){return typeof x==='string'?x.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n):''}
function normalize(x,now=Date.now()){
 const title=plainText(x.title),url=httpsUrl(x.url),stamp=Date.parse(x.publishedAt);
 if(!title||!url||!Number.isFinite(stamp)||stamp>now+300000||stamp<now-7*DAY)return null;
 const u=new URL(url);u.hash='';for(const k of [...u.searchParams.keys()])if(/^utm_|^(fbclid|gclid|ref|guccounter)$/i.test(k))u.searchParams.delete(k);
 return {id:u.href,title,url:u.href,source:plainText(x.source,80)||u.hostname,category:category(title,x.tags,x.hint),publishedAt:new Date(stamp).toISOString(),dateKind:x.dateKind==='submitted'?'submitted':'published',image:imageUrl(x.image),score:Number.isFinite(x.score)?Math.max(0,x.score):0};
}
function digest(groups,now=Date.now(),limit=35){
 const byUrl=new Map(),byTitle=new Set();
 for(const group of groups)for(const raw of group){const a=normalize(raw,now);if(!a)continue;const old=byUrl.get(a.id);if(!old||old.dateKind==='submitted'&&a.dateKind==='published'||!old.image&&a.image)byUrl.set(a.id,a)}
 const sorted=[...byUrl.values()].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)||b.score-a.score);
 const fresh=[],older=[];
 for(const a of sorted){const t=a.title.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();if(byTitle.has(t))continue;byTitle.add(t);(now-Date.parse(a.publishedAt)<=DAY?fresh:older).push(a)}
 // Keep fresh items first. Reserve room for a few older articles only if needed.
 const selected=fresh.slice(0,limit);
 // Keep the main feed fresh while allowing up to two explicitly dated earlier stories for missing categories.
 for(const k of ['India','Startups','Hardware','AI','Coding','Security']){
  if(selected.some(a=>a.category===k))continue;
  const candidate=fresh.find(a=>a.category===k)||older.find(a=>a.category===k);
  if(candidate&&selected.length<limit+2)selected.push(candidate);
 }
 if(selected.length<15)for(const a of older){if(selected.length>=15)break;if(!selected.includes(a))selected.push(a)}
 return selected.sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,limit+2);
}
function dayKey(now=Date.now()){return new Date(now-30*60000).toISOString().slice(0,10)} // 06:00 IST boundary
function feedItems(feed,source,hint=''){
 return (feed.items||[]).slice(0,35).map(i=>{
 const media=[i.mediaContent,i.mediaThumbnail,i.enclosure,i.featuredImage].flat().filter(Boolean);
 const fromMedia=media.map(x=>typeof x==='string'?x:x?.$?.url||x?.url||x?._).map(imageUrl).find(Boolean)||'';
 const embedded=[i.content,i['content:encoded'],i.description,i.summary].filter(x=>typeof x==='string').join(' ');
 const fromHtml=[...embedded.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m=>imageUrl(m[1].replace(/&amp;/g,'&'))).find(Boolean)||'';
 const image=source==='TechCrunch'?(fromMedia||fromHtml):'';
 return {title:i.title,url:i.link,publishedAt:i.isoDate||i.pubDate,source,hint,tags:(i.categories||[]).join(' '),image};
 });
}
function hnItems(data){return (data.hits||[]).filter(i=>i.url&&i.title).map(i=>({title:i.title,url:i.url,publishedAt:i.created_at,source:'Hacker News',dateKind:'submitted',score:i.points||0}))}
module.exports={DAY,category,httpsUrl,imageUrl,normalize,digest,dayKey,feedItems,hnItems};
