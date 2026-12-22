export default {async fetch(req,env){
 const p=new URL(req.url).pathname
 if(p.startsWith('/api/'))return api(req,env)
 const resource=assets[p]||(!p.includes('.')?assets['/index.html']:null)
 if(!resource)return new Response('Not found',{status:404})
 const [type,data]=resource
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 return new Response(bytes,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':p.startsWith('/assets/')?'private,max-age=86400':'no-store'}})
}}
