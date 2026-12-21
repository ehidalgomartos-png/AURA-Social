'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const {router,GUIDES,guidePath}=require('../src/public-guides-v218');
const literary=require('../src/literary-guides');
test('Public reading guides, links and sitemap',async t=>{
  const server=express().use(router).listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await require('node:events').once(server,'listening');
  async function get(path,status=200){
    const res=await fetch('http://127.0.0.1:'+server.address().port+path,{redirect:'manual'});
    assert.equal(res.status,status);
    return res.text();
  }
  const index=await get('/guias'), xml=await get('/sitemap-guias.xml');
  const paths=GUIDES.map(g=>guidePath(g.slug));
  assert.equal(new Set(paths).size,paths.length);
  assert.equal(literary.length,5);
  for(const g of GUIDES){
    const path=guidePath(g.slug), html=await get(path);
    assert.ok(index.includes('href="'+path+'"'));
    assert.ok(xml.includes(path+'</loc><lastmod>'+(g.published||'2026-10-08')));
    assert.ok(html.includes(path+'"') && html.includes('rel="canonical"'));
    assert.ok(html.includes('<h1>'+g.title+'</h1>'));
    assert.doesNotMatch(html,/http-equiv="refresh"/i);
    if(g.resource){
      assert.ok(['https://relatospicantes.com/confesiones','https://relatospicantes.com/publicar-relatos-gratis','https://relatospicantes.com/relatos-cortos'].includes(g.resource[0]));
      assert.ok(html.includes('href="'+g.resource[0]+'"'));
    }
    for(const {link:[url]} of g.sections){
      if(url.startsWith('/guias/')) assert.ok(paths.includes(url));
      if(url.startsWith('https:')) assert.equal(new URL(url).origin,'https://relatospicantes.com');
    }
  }
  await get('/guias/no-existe',404);
});
