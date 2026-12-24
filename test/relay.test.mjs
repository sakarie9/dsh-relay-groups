import test from 'node:test'
import assert from 'node:assert/strict'
import {createRelay} from '../core.js'
import '../index.js'

test('共享模型、交错请求、重启恢复、同步与失败关闭',async () => {
  const records = new Map(), route = {provider:'local',api:'openai-responses',baseURL:'https://relay.invalid/v1'}
  const profile = {...route,apiKeyEnv:'original'}
  let size = 1024, fail = false
  const a = {status:'idle',model:{current:()=>choice,select:m=>choice=m}}
  let choice = {provider:'local',model:'astra',reasoningEffort:'high'}
  const ctx = {credentials:{readRecord:async k=>structuredClone(records.get(k)),modifyRecord:async(k,f)=>records.set(k,structuredClone(await f())),deleteRecord:async k=>records.delete(k),resolve:async()=>({value:'fake-native'})},
    settings:{describe:()=>[{ns:'pi',value:profile}]},agents:{get:()=>a},
    llm:{listConfigurableProviders:()=>[{provider:'local',settingsNs:'pi',settingsPath:[],declared:true}],listModels:async()=>[{id:'astra',contextWindow:size},{id:'other'}],discoverModels:async(_,req)=>{if(fail) throw Error(req.apiKey);return [{id:'other'},{id:'new'}]}}}
  let r = createRelay(ctx)
  async function run(op,args={}) {
    const result = await r.run({...route,op,sessionId:'one',...args})
    assert.equal(JSON.stringify(result).includes('fake-'),false)
    assert.equal(result.error,undefined)
    return result
  }
  async function request(sessionId='one',provider='local',model='astra') {
    const options = {sessionId,provider,model,baseURL:profile.baseURL}
    const [result] = await Array.fromAsync(r.stream(options,async function*(){
      await new Promise(resolve=>setImmediate(resolve))
      const h = new Headers({authorization:'Bearer fake-native'})
      r.headers(options,h,()=>h)
      yield [h.get('authorization'),(await ctx.llm.listModels())[0].contextWindow]
    }))
    return result
  }
  await run('bind')
  for (const name of ['普通-A','特惠-B','C','empty']) await run('save',{name,key:`fake-${name.at(-1)}`,rate:'0.03',models:name==='C'?['other']:name==='empty'?[]:['astra']})
  const [A,B,C,D]=(await run('get')).groups
  let defaults = {provider:'local',model:'other',reasoningEffort:'low'}
  ctx.agentDefaultModel = {saveSelection:async value => { defaults = structuredClone(value) }}
  const fresh = (id,header={},firstLiveSeq=0) => r.created({id,firstLiveSeq,header:{createdAt:Date.now(),...header}})
  fresh('no-default')
  await run('default',{id:A.id})
  fresh('fresh')
  assert.equal((await request('fresh'))[0],'Bearer fake-A')
  const menu = await run('get',{sessionId:'fresh'})
  assert.equal(menu.groups.find(g => g.id === menu.active)?.name,A.name)
  const choose = (g,model) => run('select',{sessionId:'current',id:g.id,model})
  await choose(A,'astra')
  assert.deepEqual(defaults,{provider:'local',model:'astra',reasoningEffort:'high'})
  await choose(C,'other')
  assert.equal(defaults.model,'astra')
  await run('default',{sessionId:'current',id:C.id})
  assert.deepEqual(defaults,{provider:'local',model:'other'})
  await run('default',{id:A.id})
  await choose(A,'astra')
  assert.deepEqual(defaults,{provider:'local',model:'astra'})
  fresh('next')
  assert.equal((await request('next',defaults.provider,defaults.model))[0],'Bearer fake-A')
  const save = ctx.agentDefaultModel.saveSelection
  ctx.agentDefaultModel.saveSelection = async () => { throw Error('read only') }
  const partial = await choose(A,'astra')
  assert.equal(partial.defaultSaveFailed,true)
  assert.equal(partial.active,A.id)
  ctx.agentDefaultModel.saveSelection = save
  choice = {...defaults,reasoningEffort:'high'}
  assert.ok((await r.run({op:'default',id:D.id})).error)
  assert.ok((await r.run({...route,op:'save',id:A.id,name:A.name,models:[]})).error)
  const modify = ctx.credentials.modifyRecord
  ctx.credentials.modifyRecord = async () => { throw Error('storage unavailable') }
  fresh('failed')
  await assert.rejects(request('failed'),/保存失败/)
  assert.equal((await run('get',{sessionId:'failed'})).initFailed,true)
  ctx.credentials.modifyRecord = modify
  await run('select',{sessionId:'failed',id:null})
  assert.equal((await request('failed'))[0],'Bearer fake-native')
  await run('default',{id:B.id})
  assert.equal((await request('fresh'))[0],'Bearer fake-A')
  fresh('child',{origin:'subagent',parentSession:'fresh'})
  fresh('fork',{isSeeded:true})
  fresh('resumed',{},4)
  fresh('old',{createdAt:1})
  await run('select',{sessionId:'fresh',id:null})
  fresh('fresh')
  for(const sid of ['child','fork','resumed','old','fresh','no-default']) assert.equal((await request(sid))[0],'Bearer fake-native')
  fresh('second')
  await assert.rejects(request('second','local','other'),/无此模型/)
  await run('default',{id:null})
  r=createRelay(ctx)
  assert.equal((await request('second'))[0],'Bearer fake-B')
  for (const {ref} of records.get('relay-groups/index-v1').payload.groups) {
    assert.match(ref,/^relay-groups\/key-[a-z0-9-]+$/)
    assert.equal(records.get(ref)?.kind,'api-key')
  }
  await run('select',{id:A.id,model:'astra'})
  assert.deepEqual(await request(),['Bearer fake-A',1024])
  size=4096
  await run('select',{id:B.id,model:'astra'})
  assert.equal(choice.reasoningEffort,'high')
  await run('select',{id:A.id,model:'astra',sessionId:'two'})
  r=createRelay(ctx)
  assert.equal((await run('get')).active,B.id)
  for (let i=0;i<4;i++) assert.deepEqual(await Promise.all([request(),request('two')]),[['Bearer fake-B',4096],['Bearer fake-A',4096]])
  assert.equal((await request('one','unrelated'))[0],'Bearer fake-native')
  a.status='running'
  assert.ok((await r.run({op:'select',id:null,sessionId:'one'})).error)
  a.status='idle'
  for(const g of [C,D]) assert.ok((await r.run({op:'select',id:g.id,sessionId:'one',model:'astra'})).error)
  assert.equal((await run('get')).active,B.id)
  assert.deepEqual((await run('sync',{id:B.id})).preview,['other','new'])
  fail=true
  assert.match((await r.run({...route,op:'sync',id:B.id})).error,/同步失败/)
  assert.deepEqual((await run('get')).groups[1].models,['astra'])
  profile.baseURL='https://changed.invalid'
  await assert.rejects(request(),/地址/)
  profile.baseURL=route.baseURL
  await run('select',{id:C.id,model:'other'})
  assert.equal(choice.model,'other')
  assert.equal((await request('one','local','other'))[0],'Bearer fake-C')
  await run('delete',{id:C.id})
  await assert.rejects(request(),/已删除/)
  await run('select',{id:null})
  assert.equal((await request())[0],'Bearer fake-native')
  for(const [ref,v] of records) if(v.key==='fake-A') records.delete(ref)
  await assert.rejects(request('two'),/缺失/)
})
