import test from 'node:test'
import assert from 'node:assert/strict'
import {rememberEffort} from '../effort.js'
import {setImmediate as tick} from 'node:timers/promises'

test('per-route effort, replay, manual reset, stale values and rapid switching', async () => {
  let listener, supported = ['high','medium']
  const req = (await import('node:module')).createRequire(process.env.DSH_INSTALL_DIR+'/package.json')
  const {Session} = await import(req.resolve('@deepseek-ai/dsh-session-store'))
  const log = []
  const session = Session.fromData({header:{id:'s'},inheritedEventCount:0,isEmpty:true,snapshotEvents:()=>[],
    readEvents:async (from,to)=>structuredClone(log.slice(from,to)),append:events=>log.push(...events), get seq(){return log.length}}, {mode:'create'})
  const agent = {session,model:{current:()=>log.at(-1)?.data,select(data){
    session.append('model/selection',data)
    const event = log.at(-1)
    listener?.(session,event)
  }}}
  const choose = (model,reasoningEffort,provider='p') => agent.model.select({provider,model,...(reasoningEffort === undefined ? {} : {reasoningEffort})})
  choose('A','high'); choose('B','medium')
  rememberEffort({on:(_,fn)=>{listener=fn},effect:()=>{},agents:{get:()=>agent},llm:{resolveModelInfo:async()=>({reasoning:{efforts:supported.map(id=>({id}))}})}})
  const expect = async effort => { await tick(); assert.equal(agent.model.current().reasoningEffort,effort) }
  choose('A'); await expect('high')
  choose('A'); choose('B'); await expect('medium')
  choose('A'); await expect(undefined)
  choose('B',undefined,'other'); await expect(undefined)
  choose('B'); choose('A','high'); await expect('high')
  supported=['high']; choose('B'); await expect(undefined)
})
