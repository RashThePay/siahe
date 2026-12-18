import assert from 'node:assert/strict'
Object.assign(process.env,{SIAHEH_PASSWORD:'test',SESSION_SECRET:'unit',SUPABASE_URL:'https://example.invalid',SUPABASE_KEY:'test'})
const {default:handler}=await import('./api/book.mjs')
async function call(method,body,cookie){
 const r={setHeader(k,v){this[k]=v},end(){}}
 await handler({method,body,headers:{'x-siaheh':'1',cookie}},r)
 return r
}
assert.equal((await call('GET')).statusCode,401)
assert.equal((await call('POST',{password:'bad'})).statusCode,401)
const c=(await call('POST',{password:'test'}))['Set-Cookie']
assert.match(c,/HttpOnly/)
const {store}=await import('./api/book.mjs')
let etag,content
const mock={get:async(f,o)=>{assert.equal(o.useCache,false);return etag?{stream:content,blob:{etag}}:null},put:async(f,s,o)=>{
 assert.equal(o.access,'private')
 if(etag&&o.ifMatch!==etag)throw Error('conflict')
 content=s;etag=String(Number(etag||0)+1);return {etag}
}}
const data={projects:[{name:'اول'}]}
assert.equal((await store('GET',{},mock)).rev,0)
await store('PUT',{rev:0,data},mock)
assert.deepEqual((await store('GET',{},mock)).data,data)
await store('PUT',{rev:'1',data},mock)
for(const rev of [0,'1'])await assert.rejects(store('PUT',{rev,data},mock),/conflict/)
console.log('OK')
