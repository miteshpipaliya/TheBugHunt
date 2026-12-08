'use strict';
const a=require('node:assert/strict'),e=require('../lib/news-engine.cjs');
const now=Date.parse('2026-12-08T08:00:00Z');
const item=(title,url,date,source='Test',rest={})=>({title,url,publishedAt:date,source,...rest});
const d=e.digest([[item('AI model launches','https://example.org/a?utm_source=test','2026-12-08T07:00:00Z'),item('AI model launches','https://example.org/a','2026-12-08T07:00:00Z'),item('India startup raises funding','https://example.org/b','2026-12-07T08:01:00Z'),item('Future','https://example.org/c','2026-12-09T08:00:00Z'),item('Old','https://example.org/d','2026-11-01T08:00:00Z'),item('Bad','javascript:alert(1)','2026-12-08T07:00:00Z')] ],now);
a.equal(d.length,2);a.equal(d[0].category,'AI');a.equal(d[1].category,'India');a.equal(d[0].url,'https://example.org/a');
a.equal(e.dayKey(Date.parse('2026-12-08T00:29:00Z')),'2026-12-07');a.equal(e.dayKey(Date.parse('2026-12-08T00:30:00Z')),'2026-12-08');
a.equal(e.imageUrl('https://evil.example/photo.jpg'),'');a.equal(e.imageUrl('https://techcrunch.com/photo.jpg'),'https://techcrunch.com/photo.jpg');
a.equal(e.hnItems({hits:[{title:'Story',url:'https://example.com',created_at:'2026-12-08T01:00:00Z',points:42}]} )[0].dateKind,'submitted');
a.equal(e.feedItems({items:[{title:'Story',link:'https://techcrunch.com/news',isoDate:'2026-12-08T01:00:00Z',mediaContent:[{$:{url:'https://techcrunch.com/photo.jpg'}}]}]},'TechCrunch')[0].image,'https://techcrunch.com/photo.jpg');
a.equal(e.feedItems({items:[{title:'Story',link:'https://techcrunch.com/news',isoDate:'2026-12-08T01:00:00Z',content:'<img src="https://techcrunch.com/photo.jpg">'}]},'TechCrunch')[0].image,'https://techcrunch.com/photo.jpg');
console.log('11 news engine assertions passed.');

const p=require('../lib/news-photos.cjs');for(const [category,ids] of Object.entries(p.photos)){a.ok(ids.includes(Number(p.photoId(category,'https://example.org/story'))));a.ok(p.allowed.has(p.photoId(category,'https://example.org/story')))}a.equal(p.photoId('AI','same'),p.photoId('AI','same'));a.ok(!p.allowed.has('https://example.org'));console.log('16 photo catalog assertions passed.');

a.equal(e.excerpt('<p>Hello &amp; world</p><script>ignored</script>'),'Hello & world');
a.ok(e.excerpt(Array(50).fill('word').join(' ')).split(' ').length<=25);
const popular=e.digest([[item('Popular','https://example.org/pop','2026-12-08T05:00:00Z','Hacker News',{score:1000,comments:100}),item('Quiet','https://example.org/quiet','2026-12-08T05:00:00Z'),item('Yesterday','https://example.org/old','2026-12-06T05:00:00Z','Hacker News',{score:10000})]],now);
a.equal(popular.length,2);a.equal(popular[0].title,'Popular');
const merged=e.digest([[item('Same','https://example.org/same','2026-12-08T05:00:00Z','Publisher',{preview:'Short description'})],[item('Same','https://example.org/same','2026-12-08T06:00:00Z','Hacker News',{dateKind:'submitted',score:123,comments:42,discussion:'456'})]],now);
a.equal(merged[0].source,'Publisher');a.equal(merged[0].preview,'Short description');a.equal(merged[0].score,123);a.equal(merged[0].comments,42);
console.log('8 editorial ranking and excerpt assertions passed.');
