import {makeAdapter} from './adapter.mjs'
import {createRelay} from '../core.js'
import {createServer} from 'node:http'
import test from 'node:test'
import assert from 'node:assert/strict'

for(const api of ['openai-completions','openai-responses']) test(`relay → PiAiAdapter → ${api}`,async t=>{
  const seen=[]
  let status=401
  const server=createServer(async(req,res)=>{
    let body=''
    for await(const x of req) body+=x
    seen.push({auth:req.headersDistinct.authorization,body})
    if (!status) return
    res.writeHead(status,{'content-type':'application/json'})
    res.end(JSON.stringify({error:{message:'invalid'}}))
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>{server.close();server.closeAllConnections()})
  const provider='wire-local',model='wire-test',baseURL=`http://127.0.0.1:${server.address().port}/v1`
  const route={provider,baseURL,api},records=new Map()
  const relay=createRelay({credentials:{readRecord:async k=>records.get(k),modifyRecord:async(k,f)=>records.set(k,await f())},
    agents:{get:()=>({status:'idle',model:{current:()=>({provider,model})}})},settings:{describe:()=>[{ns:'pi',value:route}]},
    llm:{listConfigurableProviders:()=>[{provider,declared:true,settingsPath:[],settingsNs:'pi'}],listModels:async()=>[{id:model}]}})
  const adapter=await makeAdapter(api,baseURL,(req,h)=>relay.headers(req,h,()=>h),350)
  await relay.run({...route,op:'bind'})
  for(const name of ['A','B']) {
    const out=await relay.run({...route,op:'save',name,key:`fake-${name}`,models:[model]})
    const selection=await relay.run({op:'select',sessionId:name,id:out.groups.at(-1).id,model})
    assert.equal(selection.error,undefined)
  }
  const send=sessionId=>{
    const opts={provider,model,sessionId,messages:[{role:'user',content:[{type:'text',text:`query-${sessionId}`}]}]}
    return Array.fromAsync(relay.stream(opts,()=>adapter.stream(opts)))
  }
  for(status of [401,429,0,401]) {
    seen.length=0
    const replies=await Promise.all(['A','B'].map(id=>status ? send(id) : assert.rejects(send(id),{code:'TIMEOUT'})))
    for(const chunks of replies) {
      if(!status) continue
      assert.equal(chunks.at(-1).reason.kind,'error')
      assert.ok(!JSON.stringify(chunks).includes('fake-'))
    }
    assert.ok(seen.length>=2)
    for(const s of seen) assert.deepEqual(s.auth,[s.body.includes('query-A')?'Bearer fake-A':'Bearer fake-B'])
  }
})
