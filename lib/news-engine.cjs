'use strict';
const DAY=86400000;
const category=(title,tags='',hint='')=>{
 const s=(title+' '+tags).toLowerCase();
 if(hint==='India'||/\b(india|indian|bengaluru|bangalore|mumbai|delhi|gujarat)\b/.test(s))return 'India';
 if(/\b(startup|startups|funding|venture|founder|acquisition|raises|seed round|series [abc])\b/.test(s))return 'Startups';
 if(/\b(cybersecurity|security|vulnerability|malware|ransomware|breach|cve)\b/.test(s))return 'Security';
 if(/\b(ai|llm|llms|machine learning|deep learning|gpt|claude|gemini|agentic|openai|anthropic|artificial intelligence)\b/.test(s)||hint==='AI')return 'AI';
 if(/\b(chip|chips|semiconductor|robot|robotics|hardware|gpu|electronics|quantum|nvidia|processor)\b/.test(s))return 'Hardware';
 if(/\b(programming|developer|github|python|javascript|linux|open.source|software|coding|rust|framework|api)\b/.test(s)||hint==='Coding')return 'Coding';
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
 return [...fresh,...(fresh.length<15?older.slice(0,15-fresh.length):[])].slice(0,limit);
}
function dayKey(now=Date.now()){return new Date(now-30*60000).toISOString().slice(0,10)} // 06:00 IST boundary
function feedItems(feed,source,hint=''){
 return (feed.items||[]).slice(0,35).map(i=>{
 const media=i.mediaContent||i.mediaThumbnail||i.enclosure;const list=Array.isArray(media)?media:[media];const image=source==='TechCrunch'?list.map(x=>x?.$?.url||x?.url).find(Boolean)||'':'';
 return {title:i.title,url:i.link,publishedAt:i.isoDate||i.pubDate,source,hint,tags:(i.categories||[]).join(' '),image};
 });
}
function hnItems(data){return (data.hits||[]).filter(i=>i.url&&i.title).map(i=>({title:i.title,url:i.url,publishedAt:i.created_at,source:'Hacker News',dateKind:'submitted',score:i.points||0}))}
module.exports={DAY,category,httpsUrl,imageUrl,normalize,digest,dayKey,feedItems,hnItems};
