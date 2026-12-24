import { randomUUID } from 'node:crypto'
import { AsyncLocalStorage } from 'node:async_hooks'

class Notice extends Error {}
function check(ok, message) { if (!ok) throw new Notice(message) }
const metadata = 'relay-groups/index-v1'
const clean = url => url.replace(/\/+$/, '')
const same = (a,b) => a && b && a.id === b.id && a.api === b.api && a.baseURL === b.baseURL
const selected = (state,sid) => state.sessions.find(x => x.sid === sid)?.id ?? null
const allowed = (group,models,id) => group?.models.includes(id) && models.some(x => x.id === id)
const safe = e => e instanceof Notice ? e.message : '分组操作失败，请检查原生设置和凭据服务。'

export function providers(ctx) {
  const sections = ctx.settings.describe({redactSecrets:true})
  const result = []
  for (const row of ctx.llm.listConfigurableProviders()) {
    if (!row.declared || row.error) continue
    const section = sections.find(x => x.ns === row.settingsNs)
    const p = row.settingsPath.reduce((v,k) => v?.[k],section?.value)
    if (!p || !['openai-completions','openai-responses'].includes(p.api) || !p.baseURL) continue
    let url
    try { url = new URL(p.baseURL) } catch { continue }
    if (url.username || url.password || url.search || url.hash || url.protocol !== 'https:' && !(url.protocol === 'http:' && ['127.0.0.1','[::1]'].includes(url.hostname))) continue
    if (Object.keys(p.headers ?? {}).some(k => /authorization|api[-_]?key|token|cookie/i.test(k))) continue
    result.push({id:row.provider,name:row.displayName,api:p.api,baseURL:clean(p.baseURL),ref:p.apiKeyEnv,ns:row.settingsNs})
  }
  return result
}

export function createRelay(ctx) {
  const vault = ctx.credentials
  const local = new AsyncLocalStorage()
  const started = Date.now()
  const announced = new Set()
  const initializing = new Map()
  const failed = new Set()
  let state, queue = Promise.resolve()
  const ready = vault.readRecord(metadata).then(record => {
    state = record === undefined ? {groups:[],sessions:[],binding:null,defaultId:null} : record.payload
    check(Array.isArray(state?.sessions) && Array.isArray(state.groups),'分组索引损坏')
  }).catch(() => { state = undefined })
  async function persist(next) {
    await vault.modifyRecord(metadata,async () => ({kind:'grant',payload:next}))
    state = next
  }
  function route() {
    const p = providers(ctx).find(x => same(x,state.binding))
    check(p,'请核对并重新确认中转站地址与协议')
    return p
  }
  async function secret(group,p) {
    const value = group.native ? (await vault.resolve(group.ref))?.value : (await vault.readRecord(group.ref))?.key
    check(!group.native || group.ref === p.ref,'原生凭据引用已变更，请重新绑定')
    check(typeof value === 'string' && /^[!-~]+$/.test(value.trim()),'分组 Key 缺失或格式无效，请更换')
    return value.trim()
  }
  const catalog = async id => (await ctx.llm.listModels(id)).map(({id,name}) => ({id,name}))
  const agent = sid => sid && ctx.agents.get(sid)
  const busy = sid => agent(sid)?.status === 'running'
  // Store attachment also announces restored sessions. Only fresh root chats
  // snapshot the default; never infer a group from a missing session record.
  function created({id:sid,header,firstLiveSeq}) {
    if (firstLiveSeq !== 0 || header.createdAt < started || header.parentSession || header.origin || header.isSeeded || announced.has(sid)) return
    announced.add(sid)
    queue = queue.then(async () => {
      await ready
      if (!state?.defaultId || selected(state,sid) || failed.has(sid)) return
      await persist({...state,sessions:[...state.sessions,{sid,id:state.defaultId}]})
    }).catch(() => { failed.add(sid) }).finally(() => initializing.delete(sid))
    initializing.set(sid,queue)
  }
  async function execute(x) {
    await ready
    check(state,'无法读取分组索引')
    const {op,sessionId:sid,id} = x
    const next = structuredClone(state)
    const group = next.groups.find(g => g.id === id)
    const list = providers(ctx)
    if (op === 'save' || op === 'sync') check(same({id:x.provider,api:x.api,baseURL:x.baseURL},state.binding),'绑定已更改，请刷新后重试')
    let preview,remove,newRef,change,defaultModel,defaultSaveFailed
    if (op === 'bind') {
      const p = list.find(p => p.id === x.provider && p.baseURL === x.baseURL && p.api === x.api)
      check(p,'地址或协议不匹配')
      check(!next.binding || p.id === next.binding.id || !next.sessions.length && !next.groups.length,'请先退出所有会话分组并清空原分组')
      check(!next.sessions.some(s => busy(s.sid)),'会话正在运行')
      next.binding = {id:p.id,baseURL:p.baseURL,api:p.api}
    } else if (op === 'select') {
      const a = agent(sid)
      check(a && !busy(sid),'请在已加载的空闲会话中切换')
      next.sessions = next.sessions.filter(s => s.sid !== sid)
      if (id !== null) {
        const p = route()
        check(allowed(group,await catalog(p.id),x.model),'请选择组内已配置模型，或同步后到原生设置添加')
        await secret(group,p)
        next.sessions.push({sid,id})
        change = () => {
          const current = a.model.current()
          const keep = current?.provider === p.id && current.model === x.model
          const selection = keep ? current : {provider:p.id,model:x.model}
          if (!keep) a.model.select(selection)
          if (id === next.defaultId) defaultModel = selection
        }
      }
    } else if (op === 'default') {
      check(group || id === null,'分组不存在')
      if (group) {
        const provider = route().id, models = await catalog(provider)
        check(models.some(m => group.models.includes(m.id)),'默认组至少需要一个可用模型')
        const current = sid && agent(sid)?.model.current()
        if (selected(state,sid) === id && current?.provider === provider && allowed(group,models,current.model)) defaultModel = current
      }
      next.defaultId = id
    } else if (op === 'save' || op === 'delete') {
      check(!id || group,'分组已删除')
      check(!group || !next.sessions.some(s => s.id === id && busy(s.sid)),'仍有会话正在使用该组')
      if (op === 'delete') {
        check(group,'分组不存在')
        next.groups.splice(next.groups.indexOf(group),1)
        if (id === next.defaultId) next.defaultId = null
        // Keep session tombstones: never interpret deletion as an opt-out.
        if (!group.native) remove = group.ref
      } else {
        const p = route()
        const name = x.name.trim(), rate = String(x.rate ?? '').trim(), note = String(x.note ?? '')
        check(name && name.length <= 80 && !next.groups.some(g => g !== group && g.name === name),'分组名为空、过长或已存在')
        check(!rate || /^\d+(\.\d+)?$/.test(rate),'倍率应为非负数')
        const models = [...new Set(x.models ?? group?.models ?? [])]
        check(models.every(m => typeof m === 'string' && m.length),'模型 ID 无效')
        if (group && id === next.defaultId) check((await catalog(p.id)).some(m => models.includes(m.id)),'请保留至少一个可用模型，或先取消默认')
        const native = x.native ?? group?.native ?? false
        let ref = group?.ref
        if (native) {
          check(p.ref,'原生 Provider 未指定凭据引用')
          ref = p.ref
          await secret({native,ref},p)
        } else if (x.key?.trim()) {
          const key = x.key.trim()
          check(/^[!-~]+$/.test(key),'Key 格式不正确')
          // DSH validates record IDs on reload; a UUID can start with a digit.
          ref = newRef = `relay-groups/key-${randomUUID()}`
          await vault.modifyRecord(ref,async () => ({kind:'api-key',key}))
        } else check(group && !group.native,'请填写专属 Key')
        if (group && !group.native && ref !== group.ref) remove = group.ref
        const patch = {id:group?.id ?? randomUUID(),name,rate,note,models,native,ref}
        if (group) Object.assign(group,patch)
        else next.groups.push(patch)
      }
    } else if (op === 'sync') {
      check(group,'请选择已保存分组')
      const p = route(), apiKey = await secret(group,p)
      try {
        const rows = await ctx.llm.discoverModels(p.ns,{provider:p.id,api:p.api,baseURL:p.baseURL,apiKey},AbortSignal.timeout(15000))
        preview = [...new Set(rows.map(r => r.id).filter(m => typeof m === 'string' && !m.includes(apiKey)))]
      } catch { throw new Notice('同步失败，已保留原列表；可手动勾选模型') }
    } else check(op === 'get','未知操作')
    if (!['get','sync'].includes(op)) {
      const before = state
      try {
        await persist(next)
        if (op === 'select' && busy(sid) || ['save','delete','bind'].includes(op) && before.sessions.some(s => (op === 'bind' || s.id === id) && busy(s.sid))) {
          throw new Notice('会话已开始，请稍后重试')
        }
        change?.()
        if (op === 'select') failed.delete(sid)
      } catch (e) {
        if (state === next) await persist(before)
        if (newRef) await vault.deleteRecord(newRef)
        throw e
      }
      // Like DSH's model picker, keep the session selection if the profile write fails.
      if (defaultModel) {
        try { await ctx.agentDefaultModel.saveSelection(defaultModel) }
        catch { defaultSaveFailed = true }
      }
      if (remove?.startsWith('relay-groups/') && remove !== metadata && !next.groups.some(g => g.ref === remove)) await vault.deleteRecord(remove)
    }
    const provider = state.binding?.id ?? ''
    const valid = list.some(p => same(p,state.binding))
    return {providers:list.map(({ref,ns,...rest}) => rest),provider,models:valid ? await catalog(provider) : [],
      groups:state.groups.map(({ref,...rest}) => rest),active:selected(state,sid),defaultId:state.defaultId,busy:busy(sid),...(preview ? {preview} : {}),
      initFailed:failed.has(sid),...(defaultSaveFailed ? {defaultSaveFailed} : {}),...(provider && !valid ? {warning:'端点已变更，请重新绑定'} : {})}
  }
  function run(x) {
    queue = queue.then(() => execute(x)).catch(e => ({error:safe(e)}))
    return queue
  }
  function headers(req,h,next) {
    const out = next()
    if (!req.sessionId) return out
    check(state,'分组服务未就绪')
    if (req.provider !== state.binding?.id || !selected(state,req.sessionId)) return out
    const r = local.getStore()
    check(r && r.sid === req.sessionId && r.model === req.model && r.id === selected(state,r.sid) && clean(req.baseURL) === r.p.baseURL && same(route(),r.p),'分组或目标地址不一致，已阻止发送')
    out.set('authorization',`Bearer ${r.key}`)
    return out
  }
  function stream(options,next) {
    const source = next()
    return (async function* () {
      await ready
      const {sessionId:sid,provider,model} = options
      if (initializing.has(sid)) await initializing.get(sid)
      check(state,'无法读取分组索引')
      check(provider !== state.binding?.id || !failed.has(sid),'默认分组保存失败，请重新选择或退出分组')
      const id = selected(state,sid)
      if (!id || state.binding?.id !== provider) return yield* source
      let r
      try {
        const p = route(), group = state.groups.find(g => g.id === id)
        check(group,'活动分组已删除，请重新选择或退出分组')
        check(allowed(group,await catalog(provider),model),'该组无此模型，请同步或到原生设置添加')
        r = {sid,model,id,p,key:await secret(group,p)}
      } catch (e) { throw new Notice(safe(e)) }
      const iter = local.run(r,() => source[Symbol.asyncIterator]())
      try {
        while (true) {
          const item = await local.run(r,() => iter.next())
          if (item.done) return
          const c = item.value
          if (c.type === 'finish' && c.reason.failure) {
            const f = c.reason.failure
            yield {...c,reason:{...c.reason,failure:{code:f.code,status:f.status,providerRetryAfterMs:f.providerRetryAfterMs,message:f.status === 401 ? '分组鉴权失败，请更换 Key' : '分组请求失败，未切换凭据'}}}
          } else yield c
        }
      } finally { await local.run(r,() => iter.return?.()) }
    })()
  }
  return {run,headers,stream,created}
}
