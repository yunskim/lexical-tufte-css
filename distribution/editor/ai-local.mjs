#!/usr/bin/env node
// Serve only the standalone paragraph page and the private, same-origin AI API.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createAIProviders} from './server/ai.mjs';

const host=createAIProviders();
const page=readFileSync(new URL('./ai-local.html',import.meta.url),'utf8');
const server=createServer(async(req,res)=>{
 const origin='http://127.0.0.1:'+server.address().port;
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 const send=(status,data)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(data));
 };
 if(req.headers.host!==origin.slice(7)||req.headers.origin&&req.headers.origin!==origin)return send(403,{});
 if(req.url==='/'&&req.method==='GET'){
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  return res.end(page);
 }
 if(req.headers.origin!==origin||req.method!=='POST'||req.headers['content-type']!=='application/json')return send(403,{});
 const route=req.url.match(/^\/api\/ai\/(providers|connect|disconnect|suggest)$/);
 if(!route)return send(404,{});
 const stop=new AbortController();
 res.once('close',()=>{if(!res.writableEnded)stop.abort();});
 try{
  let raw='';
  for await(const part of req.setEncoding('utf8')){
   raw+=part;
   if(raw.length>65536)return send(413,{});
  }
  send(200,await host.request(route[1],JSON.parse(raw),stop.signal));
 }catch{send(400,{error:'AI request failed'});}
});
server.once('close',()=>host.close());
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>{
 host.close();
 server.close();
 server.closeAllConnections();
});
