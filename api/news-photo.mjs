import { cors } from '../lib/cors.mjs';
import catalog from '../lib/news-photos.cjs';
const {allowed}=catalog;
export default async function handler(req,res){
 if(cors(req,res))return;
 const id=String(req.query?.id||'');
 if(req.method!=='GET'&&req.method!=='HEAD'){res.setHeader('Allow','GET, HEAD');return res.status(405).end()}
 if(!allowed.has(id))return res.status(404).end();
 const url='https://images.pexels.com/photos/'+id+'/pexels-photo-'+id+'.jpeg?auto=compress&cs=tinysrgb&w=720';
 try{
 const r=await fetch(url,{signal:AbortSignal.timeout(6500),redirect:'error'});
 if(!r.ok||!/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(r.headers.get('content-type')||''))throw Error('Image unavailable');
 const length=Number(r.headers.get('content-length')||0);if(length>1500000)throw Error('Image too large');
 const data=Buffer.from(await r.arrayBuffer());if(!data.length||data.length>1500000)throw Error('Image size invalid');
 res.setHeader('Content-Type',r.headers.get('content-type'));
 res.setHeader('Cache-Control','public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
 res.setHeader('Vercel-CDN-Cache-Control','public, max-age=604800, stale-while-revalidate=86400');
 res.setHeader('X-Image-Source','Pexels stock illustration');
 return req.method==='HEAD'?res.status(200).end():res.status(200).send(data);
 }catch(e){console.error('News photo '+id+': '+e.message);res.setHeader('Cache-Control','no-store');return res.status(502).end()}
}
