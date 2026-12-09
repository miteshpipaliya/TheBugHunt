import { cors } from '../lib/cors.mjs';
import seed from '../data/news-briefings.json' with {type:'json'};
export default async function handler(req,res){
 if(cors(req,res))return;
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end()}
 let data=seed;try{const r=await fetch('https://raw.githubusercontent.com/miteshpipaliya/TheBugHunt/main/data/news-briefings.json',{signal:AbortSignal.timeout(3500)});if(r.ok){const raw=await r.text();if(raw.length<500000){const d=JSON.parse(raw);if(d.version===1&&d.articles&&typeof d.articles==='object')data=d}}}catch{}
 res.setHeader('Cache-Control','public, max-age=60, s-maxage=300, stale-while-revalidate=60');return res.status(200).json(data);
}
