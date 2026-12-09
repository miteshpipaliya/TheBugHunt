import { cors } from '../lib/cors.mjs';
import Parser from 'rss-parser';
import { getCache } from '@vercel/functions';
import engine from '../lib/news-engine.cjs';
import catalog from '../lib/news-photos.cjs';
const {digest,dayKey,feedItems,hnItems,DAY}=engine;
const parser=new Parser({customFields:{item:[['media:content','mediaContent',{keepArray:true}],['media:thumbnail','mediaThumbnail',{keepArray:true}],['image','featuredImage',{keepArray:true}],['description','description'],['content:encoded','content:encoded']]}});
const feeds=[
 ['TechCrunch','https://techcrunch.com/feed/',''],
 ['TechCrunch','https://techcrunch.com/tag/india/feed/','India'],
 ['GitHub Blog','https://github.blog/feed/','Coding'],
 ['OpenAI News','https://openai.com/news/rss.xml','AI']
];
const key='mitdev-thebughunt-techradar-v4';
async function read(url,json=false){
 let err;for(let i=0;i<2;i++){try{const r=await fetch(url,{signal:AbortSignal.timeout(4500),headers:{'User-Agent':'Kiro personal news reader/1.0','Accept':json?'application/json':'application/rss+xml, application/xml, text/xml, */*'}});if(!r.ok)throw Error('HTTP '+r.status);return json?await r.json():await r.text()}catch(e){err=e}}
 throw err;
}
async function collect(now){
 const requests=feeds.map(([source,url,hint])=>read(url).then(s=>parser.parseString(s)).then(f=>feedItems(f,source,hint)));
 const cutoff=Math.floor((now-3*DAY)/1000);
 requests.push(read('https://hn.algolia.com/api/v1/search?tags=story&numericFilters=created_at_i%3E'+cutoff+'&hitsPerPage=70',true).then(hnItems));
 const settled=await Promise.allSettled(requests),groups=settled.filter(x=>x.status==='fulfilled').map(x=>x.value);
 const articles=digest(groups,now).map(a=>({...a,stockPhoto:catalog.photoId(a.category,a.url)}));
 const sources=settled.map((x,i)=>({name:i<feeds.length?feeds[i][0]+(feeds[i][2]==='India'?' India':''):'Hacker News',ok:x.status==='fulfilled',count:x.status==='fulfilled'?x.value.length:0}));
 if(!articles.length)throw Error('No usable recent articles from configured sources.');
 return {version:1,day:dayKey(now),updatedAt:new Date(now).toISOString(),articles,sources,olderOnly:articles.every(a=>now-Date.parse(a.publishedAt)>DAY)};
}
let pending=null;
export default async function handler(req,res){
 if(cors(req,res))return;
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).json({error:'GET required'})}
 res.setHeader('Cache-Control','no-store');
 let cache,old;
 try{cache=getCache();old=await cache.get(key)}catch(e){console.error('News cache read failed',e.message)}
 const now=Date.now();
 const manual=req.query?.refresh==='1',age=now-Date.parse(old?.updatedAt||'');
 // Bound refresh cost to one collection per five minutes per regional cache.
 if(old?.articles?.length&&old.day===dayKey(now)&&age>=0&&age<DAY&&(!manual||age<300000))return res.status(200).json({...old,stale:false,refreshLimited:manual&&age<300000});
 try{
  if(!pending)pending=collect(now).finally(()=>{pending=null});
  const data=await pending;
  try{await cache?.set(key,data,{ttl:7*86400,tags:['mitdev-techradar']})}catch(e){console.error('News cache write failed',e.message)}
  return res.status(200).json({...data,stale:false});
 }catch(e){console.error('Tech Radar refresh failed',e.message);if(old?.articles?.length)return res.status(200).json({...old,stale:true});return res.status(503).json({error:'News sources unavailable. Please try again later.'})}
}
