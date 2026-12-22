// Fold each session's existing model choices once, then consume only new events.
export function rememberEffort(ctx) {
  const sessions = new WeakMap()
  let live = true
  ctx.effect(() => () => { live = false })
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'model/selection') return
    let state = sessions.get(session)
    if (!state) {
      state = { choices: new Map(), offset: 0 }
      sessions.set(session, state)
    }
    state.latest = event
    // Read only the missing interval, after the append has committed. A later
    // selection supersedes this read and will consume the entire interval.
    Promise.resolve().then(async () => {
      if (!live || state.latest !== event) return
      const events = await session.readEvents(state.offset, event.seq + 1)
      if (!live || state.latest !== event) return
      let restore
      for (const e of events) {
        if (e.type !== 'model/selection' && e.type !== 'request/header') continue
        const header = e.type === 'request/header' ? e.data.header : null
        const {provider,model,reasoningEffort} = header ? header.config : e.data
        const key = JSON.stringify([provider,model])
        const sameRoute = state.current === key
        state.current = key
        if (header) {
          if (!state.choices.has(key) && !header.adapterDefaults?.reasoningEffort && reasoningEffort) state.choices.set(key,reasoningEffort)
        } else if (reasoningEffort !== undefined || sameRoute) {
          state.choices.set(key,reasoningEffort)
        } else if (e.seq === event.seq) restore = state.choices.get(key)
      }
      state.offset = event.seq + 1
      if (!restore) return
      const {provider,model} = event.data
      const info = await ctx.llm.resolveModelInfo(provider,model)
      if (!live || state.latest !== event || !info.reasoning?.efforts.some(level => level.id === restore)) return
      const agent = ctx.agents.get(session.id)
      if (!agent || agent.session.id !== session.id) return
      const current = agent.model.current()
      if (current?.provider === provider && current.model === model && current.reasoningEffort === undefined) {
        agent.model.select({provider,model,reasoningEffort:restore})
      }
    }).catch(() => { if (live) ctx.logger?.warn('Relay groups: unable to restore reasoning effort') })
  })
}
