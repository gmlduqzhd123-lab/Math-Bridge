// Build-specific file list. Ready only after every critical file has been cached.
const {version,core,rest}=/*MANIFEST*/null
const prefix='math-bridge-v'
const name=prefix+version
const absolute=path=>new URL(path,self.registration.scope).href
const known=new Set([...core,...rest].map(absolute))
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(name)
 await cache.addAll(core.map(x=>new Request(absolute(x),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const nav=req.mode==='navigate'
 if(!nav&&!known.has(req.url))return
 e.respondWith((async()=>{
 const cache=await caches.open(name)
 const hit=await cache.match(nav?absolute('index.html'):req)
 if(hit&&!nav&&!req.headers.has('Range'))return hit
 try{
 const res=await fetch(nav?new Request(req,{cache:'no-cache'}):req)
 if(!nav&&!hit&&res.status===200)await cache.put(req,res.clone()).catch(()=>{})
 return res
 }catch{
 if(!hit)return Response.error()
 const range=req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
 if(range){
 const data=await hit.arrayBuffer()
 const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),data.byteLength-1):data.byteLength-1
 if(start>end)return new Response(null,{status:416})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+data.byteLength,'Accept-Ranges':'bytes','Content-Type':hit.headers.get('Content-Type')||'audio/mpeg'}})
 }
 return hit
 }
 })())
})
self.addEventListener('message',e=>{
 if(!['check','prepare'].includes(e.data))return
 const port=e.ports[0]
 e.waitUntil((async()=>{
 const cache=await caches.open(name)
 try{
 const missing=async()=>{const all=new Set((await cache.keys()).map(r=>r.url));return [...core,...rest].filter(file=>!all.has(absolute(file)))}
 const files=await missing()
 if(e.data==='prepare'){
 for(let i=0;i<files.length;i+=4){
 await cache.addAll(files.slice(i,i+4).map(absolute))
 port.postMessage({pending:Math.max(0,files.length-i-4)})
 }
 }
 const left=await missing()
 port.postMessage({status:left.length?(left.some(x=>core.includes(x))?'error':'basic'):'ready'})
 }catch{port.postMessage({status:'error'})}
 })())
})
