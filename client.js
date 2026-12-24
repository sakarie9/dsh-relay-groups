window.__ModuleLoader__.load({
  id: '@local/relay-groups',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useRef, useEffect, useSyncExternalStore } = React
    const ns = 'local-relay-groups'
    const copy = {
      title: ['中转站分组', 'Relay groups'], off: ['原生凭据', 'Native key'], deleted: ['分组失效', 'Group unavailable'],
      manage: ['管理分组', 'Manage groups'], add: ['＋ 导入分组', '＋ Import group'], edit: ['编辑', 'Edit'],
      exit: ['退出分组，恢复原生凭据', 'Exit groups and restore native key'],
      bind: ['确认信任并绑定', 'Trust and bind'], trust: ['请核对地址和协议。分组 Key 仅发送到此中转站。', 'Verify the URL and protocol. Group keys will be sent to this relay.'],
      missing: ['先在「设置 → 模型」添加自定义提供商。', 'Add a custom provider in Settings → Models first.'],
      empty: ['无可用模型，请同步或在「设置 → 模型」添加后勾选。', 'No usable models. Sync or add models under Settings → Models and select them.'],
      confirm: ['确认切换', 'Confirm switch'], cancel: ['取消', 'Cancel'], back: ['返回', 'Back'],
      choose: ['当前模型不适用于目标组。请选择模型并确认，取消则不切换。', 'The current model cannot be used in this group. Choose a model and confirm, or cancel to keep the current selection.'],
      models: ['组内可用模型', 'Available models'], sync: ['同步模型', 'Sync models'], save: ['保存', 'Save'],
      del: ['删除', 'Delete'], remove: ['仅删除本地分组，不撤销站点 Key。使用该组的会话将无法继续使用它。', 'Remove this local group? The relay key is not revoked. Sessions using the group will lose access to it.'],
      star: ['设为默认', 'Make default'], unstar: ['取消默认', 'Clear default'],
      hint: ['在对话中选择默认组，或将当前组设为默认，会同时保存新对话的默认模型。临时切组不影响默认模型。倍率仅供参考。', 'Selecting the default group or making the active group default in chat also saves the model for new chats. Temporary groups do not change the default model. Rates are estimates.'],
      defaultSaveFailed: ['分组已更新，但新对话的默认模型保存失败。请重新选择默认组。', 'Group updated, but the default model could not be saved. Select the default group again.'],
      inactive: ['未启用', 'Inactive'],
      unreadable: ['分组读取失败', 'Group lookup failed'],
      name: ['分组名称', 'Group name'], rate: ['倍率（可选）', 'Rate (optional)'], note: ['备注（可选）', 'Note (optional)'],
      key: ['专属 API Key', 'Group API key'], replace: ['新 API Key（留空保留）', 'New API key (leave blank to keep)'],
      native: ['引用此提供商的原生凭据', 'Use this provider’s native key'],
      intro: ['请先在中转站为该组申请专属 Key。可手选模型，或保存后同步。', 'Obtain a key for this group from the relay. Select models manually or sync after saving.'],
      preview: ['同步预览 · 核对勾选后保存，取消不生效。', 'Sync preview · Review and save, or cancel to discard.'],
      extra: ['未配置，请在「设置 → 模型」添加', 'Not configured; add under Settings → Models'],
      busy: ['执行中，暂时不能切换。', 'Cannot switch during a turn.'],
      failure: ['无法读取或确认更改，请刷新核对后再操作。', 'Could not verify the result. Refresh before proceeding.'], refresh: ['刷新', 'Refresh'],
      wrong: ['当前提供商或模型与分组不匹配。', 'Current provider or model does not match this group.'],
      loading: ['加载中…', 'Loading…'], bound: ['当前提供商', 'Current provider'], change: ['更改绑定', 'Change binding'],
      labelFailed: ['默认组保存失败，请重新选择或退出分组。', 'Could not save the default group. Select a group or exit groups.'],
    }
    const css = `
.rg-surface,.rg-trigger{font:inherit;font-size:13px;color:var(--dsw-alias-label-primary);line-height:1.5;overflow-wrap:anywhere}
.rg-surface{display:grid;gap:12px;min-width:0;grid-template-columns:minmax(0,1fr);text-align:start;white-space:normal}
.rg-pane{max-height:min(56dvh,420px);overflow:auto;overscroll-behavior:contain;padding:6px;gap:6px}
.rg-pane.rg-list button{border:0;padding:8px;min-height:34px;font-size:14px}
.rg-line{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.rg-line>strong{flex:1;min-width:6em;font-size:15px}
.rg-surface button{cursor:pointer;background:transparent;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;padding:6px 10px;color:inherit;font:inherit;text-align:start;max-width:100%}
.rg-trigger{box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:6px;width:100%;height:34px;padding:0 8px;white-space:nowrap;background:transparent;border:0;border-radius:var(--dsw-radius-md);font-family:inherit;font-size:13px;font-weight:400;line-height:20px;text-align:start}
.rg-trigger span{flex:1;min-width:0;text-align:end;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}
.rg-trigger svg{flex:none;width:12px;height:12px;color:var(--dsw-alias-label-tertiary)}.rg-trigger:disabled{opacity:.5;cursor:default}
.rg-trigger:hover,.rg-trigger:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
.rg-surface button:hover,.rg-surface button[aria-pressed=true]{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2)}
.rg-surface button:disabled{opacity:.55;cursor:not-allowed}.rg-surface .rg-primary{color:var(--dsw-alias-brand-primary);border-color:currentColor}
.rg-surface small{font-size:12px;color:var(--dsw-alias-label-secondary)}.rg-surface [role=alert],.rg-surface .rg-danger,.rg-trigger[data-warning]{color:var(--dsw-alias-state-error-primary)}
.rg-surface input:not([type=checkbox]),.rg-surface select{box-sizing:border-box;display:block;width:100%;padding:8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit}
.rg-surface label{display:block}.rg-surface input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary);margin-inline-end:6px}
.rg-box{padding:10px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;display:grid;gap:7px;grid-template-columns:minmax(0,1fr)}.rg-surface progress{width:100%;height:5px;accent-color:var(--dsw-alias-brand-primary)}
`
    const display = g => g.name + (g.rate ? ` ×${g.rate}` : '')
    const modelLabel = m => m.name && m.name !== m.id ? `${m.name} · ${m.id}` : m.id
    const row = (...children) => h('div', { className: 'rg-line' }, ...children)
    const box = (...children) => h('div', { className: 'rg-box' }, ...children)
    const tip = text => h('small', null, text)
    const alert = text => text && h('div', { role: 'alert' }, text)
    const option = (id, text) => h('option', { key: id, value: id }, text)

    return {
      inject: ['connection', 'slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        const dict = i => Object.fromEntries(Object.entries(copy).map(([k, v]) => [k, v[i]]))
        ctx.effect(() => ctx.locale.register(ns, { zh: dict(0), en: dict(1) }))
        const t = ctx.locale.bind(ns)
        const listeners = new Set()
        const captions = new Set()
        function Chat({ sessionId, directory, openPane, dismiss, locked }) {
          const state = useSyncExternalStore(fn => directory.subscribe(fn), () => directory.getSnapshot())
          return h(Panel, { key: sessionId, sessionId, openPane, dismiss, locked, current: state.current, selecting: state.status === 'selecting' })
        }
        function Panel({ sessionId, current, selecting, openPane, dismiss, locked }) {
          const chat = !!sessionId
          const [data, setData] = useState(null)
          const [error, setError] = useState('')
          const [pending, setPending] = useState(false)
          const [page, setPage] = useState(chat ? 'menu' : 'manage')
          const [draft, setDraft] = useState(null)
          const [preview, setPreview] = useState(null)
          const [target, setTarget] = useState(null)
          const [model, setModel] = useState('')
          const [provider, setProvider] = useState('')
          const key = useRef(null), request = useRef(null)
          const refresh = () => run('get')
          const browsing = page === 'manage' || page === 'menu'
          useEffect(() => () => request.current?.abort(), [])
          useEffect(() => {
            if (!browsing) return
            refresh()
            listeners.add(refresh)
            return () => listeners.delete(refresh)
          }, [browsing])
          function go(next) {
            if (key.current) key.current.value = ''
            setError(''); setDraft(null); setPreview(null); setProvider(''); setPage(next)
          }
          async function run(op, values = {}, success) {
            if (request.current && !request.current.signal.aborted) return
            const controller = request.current = new AbortController()
            setPending(true); setError('')
            try {
              const input = { op, ...(sessionId ? { sessionId } : {}), ...values }
              const res = await ctx.connection.rpc.call('/api', 'relayGroups/run', { args: { input } }, controller.signal)
              if (controller.signal.aborted) return
              if (!res.ok || !res.value) throw new Error()
              const result = res.value
              if (result.error) { setError(result.error); return }
              setData(result)
              if (sessionId) for (const receive of captions) receive(sessionId,result)
              if (result.defaultSaveFailed) setError(t('defaultSaveFailed'))
              else success?.(result)
              if (!['get', 'sync'].includes(op)) for (const fn of listeners) fn()
            } catch { if (!controller.signal.aborted) setError(t('failure')) }
            finally { if (request.current === controller) { request.current = null; setPending(false) } }
          }
          const btn = (text, onClick, props = {}) => h('button', { type: 'button', onClick, ...props, disabled: pending || props.disabled }, text)
          const primary = (text, fn, disabled) => btn(text, fn, { disabled, className: 'rg-primary' })
          const active = data?.groups.find(g => g.id === data.active)
          const bound = data?.warning ? null : data?.providers.find(p => p.id === data.provider)
          const groups = [...(data?.groups || [])].sort((a,b) => Number(b.id === data.defaultId) - Number(a.id === data.defaultId))
          const available = group => data.models.filter(m => group.models.includes(m.id))
          const matches = group => current?.provider === data.provider && available(group).some(m => m.id === current.model)
          const warning = data?.warning || (data?.active && (!active || !matches(active)))
          const caption = data?.initFailed ? t('labelFailed') : error ? t('deleted') : active ? display(active) : data?.active ? t('deleted') : data ? t('off') : t('loading')
          const lock = locked || data?.busy || selecting
          function select(id, model) {
            run('select', { id, ...(model ? { model } : {}) }, () => dismiss())
          }
          function choose(group) {
            if (matches(group)) return select(group.id, current.model)
            go('choose'); setTarget(group); setModel(available(group)[0]?.id || '')
          }
          function edit(group, ids = null) {
            go('edit'); setPreview(ids)
            const initial = group || { name: '', rate: '', note: '', native: false, models: [] }
            setDraft({ ...initial, models: ids ? data.models.filter(m => ids.includes(m.id)).map(m => m.id) : initial.models })
          }
          const endpoint = p => ({ provider: p.id, baseURL: p.baseURL, api: p.api })
          const showProvider = p => box(h('strong', null, p.name || p.id), p.baseURL, tip(p.api))
          function manage() {
            if (!bound || page === 'bind') {
              const p = data.providers.find(p => p.id === (provider || data.provider)) || data.providers[0]
              return h(React.Fragment, null, p ? h(React.Fragment, null,
                h('select', { 'aria-label': t('bound'), value: p.id, onChange: e => setProvider(e.target.value) },
                  data.providers.map(item => option(item.id, `${item.name} · ${item.id}`))),
                showProvider(p), tip(t('trust')), primary(t('bind'), () => run('bind', endpoint(p), () => go('manage')))) : tip(t('missing')),
                bound && btn(t('cancel'), () => go('manage')))
            }
            return h(React.Fragment, null, showProvider(bound),
              row(primary(t('add'), () => edit()), btn(t('change'), () => go('bind')), btn(t('refresh'), refresh)), tip(t('hint')),
              groups.map(g => h('div', { className: 'rg-box', key: g.id },
                h('strong', null, g.id === data.defaultId ? '★ ' : '', display(g)), g.note && tip(g.note),
                available(g).length ? tip(available(g).map(modelLabel).join(' / ')) : alert(t('empty')),
                row(btn(t('edit'), () => edit(g)), btn(t('sync'), () => run('sync', { id: g.id, ...endpoint(bound) }, result => edit(g, result.preview))),
                  btn(t(g.id === data.defaultId ? 'unstar' : 'star'), () => run('default', { id: g.id === data.defaultId ? null : g.id }), { disabled: g.id !== data.defaultId && !available(g).length }),
                  btn(t('del'), () => { go('delete'); setTarget(g) }, { className: 'rg-danger' })))))
          }
          function editor() {
            const patch = changes => setDraft({ ...draft, ...changes })
            const field = name => h('label', null, t(name), h('input', { value: draft[name], onChange: e => patch({ [name]: e.target.value }) }))
            const check = (label, checked, toggle, id) => h('label', { key: id }, h('input', { type: 'checkbox', checked, onChange: e => toggle(e.target.checked) }), label)
            const before = data.groups.find(g => g.id === draft.id)
            const extras = preview?.filter(id => !data.models.some(m => m.id === id)) || []
            const save = () => {
              const value = key.current?.value.trim()
              if (!draft.native && (!before || before.native) && !value) { key.current?.reportValidity(); key.current?.focus(); return }
              if (key.current) key.current.value = ''
              run('save', { ...endpoint(bound), ...draft, ...(value ? { key: value } : {}) }, () => go('manage'))
            }
            return h(React.Fragment, null, tip(bound.baseURL), preview ? h('strong', null, t('preview')) : tip(t('intro')),
              field('name'), field('rate'), field('note'), check(t('native'), draft.native, native => patch({ native })),
              !draft.native && h('label', null, t(before && !before.native ? 'replace' : 'key'),
                h('input', { type: 'password', ref: key, autoComplete: 'new-password', spellCheck: false, required: !before || before.native })),
              box(h('strong', null, t('models')), !data.models.length && tip(t('empty')),
                data.models.map(m => check((preview && before.models.includes(m.id) !== preview.includes(m.id) ? (preview.includes(m.id) ? '＋ ' : '− ') : '') + modelLabel(m),
                  draft.models.includes(m.id), yes => patch({ models: yes ? [...draft.models, m.id] : draft.models.filter(id => id !== m.id) }), m.id))),
              extras.length > 0 && tip(`${t('extra')}: ${extras.join(', ')}`),
              row(primary(t('save'), save, !draft.name.trim()), btn(t('cancel'), () => go('manage'))))
          }
          function content() {
            if (!data) return pending ? tip(t('loading')) : btn(t('refresh'), refresh)
            if (page === 'edit') return editor()
            if (page === 'delete') return box(h('strong', null, display(target)), t('remove'), row(
              btn(t('del'), () => run('delete', { id: target.id }, () => go('manage')), { className: 'rg-danger' }), btn(t('cancel'), () => go('manage'))))
            if (page === 'choose') return box(h('strong', null, display(target)),
              model ? h(React.Fragment, null, tip(t('choose')), tip(`${current?.provider || '—'}/${current?.model || '—'} → ${data.provider}`),
                h('select', { value: model, 'aria-label': t('models'), onChange: e => setModel(e.target.value) }, available(target).map(m => option(m.id, modelLabel(m)))),
                primary(t('confirm'), () => select(target.id, model), lock)) : alert(t('empty')),
              btn(t('cancel'), () => go('menu')))
            if (page !== 'menu') return manage()
            return h(React.Fragment, null, lock && tip(t('busy')), !data.warning && warning && alert(t(active ? 'wrong' : 'deleted')),
              groups.map(g => btn(`${g.id === data.active ? '✓ ' : ''}${display(g)}${g.id === data.defaultId ? ' ★' : ''}`, () => choose(g),
                { key: g.id, 'aria-pressed': g.id === data.active, disabled: lock || !bound, title: available(g).map(modelLabel).join(', ') || t('empty') })),
              active && tip(`${t('models')}: ${available(active).map(modelLabel).join(' / ') || t('empty')}`),
              data.initFailed && alert(t('labelFailed')),
              (data.active || data.initFailed) && btn(t('exit'), () => select(null), { disabled: lock }),
              btn(t('manage'), () => go('manage')), primary(t('add'), () => bound ? edit() : go('manage')))
          }
          if (openPane) return h(React.Fragment, null, h('style', null, css),
            h('button', { type: 'button', role: 'menuitem', className: 'rg-trigger', disabled: locked,
              'data-model-menu-pane': 'relay-groups', 'data-warning': warning || error ? '' : undefined,
              onClick: () => openPane({ key: 'relay-groups', title: t('title') }) },
              t('title'), h('span', { title: caption }, caption),
              h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true },
                h('path', { d: 'M6 4l4 4-4 4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))))
          const body = h('div', { className: chat ? 'rg-surface rg-pane' + (page === 'menu' ? ' rg-list' : '') : 'rg-surface' },
            (!chat || page === 'manage' || page === 'edit') && row(h('strong', null, t(page === 'edit' ? draft.id ? 'edit' : 'add' : chat ? 'manage' : 'title')),
              chat && page === 'manage' && btn(t('back'), () => go('menu'))),
            pending && h('progress', { 'aria-label': t('loading') }), alert(data?.warning), content(), alert(error))
          return h(React.Fragment, null, h('style', null, css), body)
        }
        const register = (name, order, component, props = {}) => ctx.slots.inject(name, () => ctx.slots.register({
          name, order, id: 'relay-groups', locale: ns, label: () => t('title'), ...props,
        }, component))
        register('settings.section', 15, () => h(Panel))
        const inject = sessionId => ({ directory: ctx.modelDirectories.directoryFor(sessionId).store })
        register('conversation.input.model.options', -10, Chat, { inject })
        function GroupName({sessionId,provider,model}) {
          const [group,setGroup] = useState(null)
          useEffect(() => {
            let request, retry
            function receive(sid,value) {
              if (sid !== sessionId) return
              clearTimeout(retry)
              request?.abort()
              const active = value.groups.find(item => item.id === value.active)
              setGroup({provider:value.provider,active:!!value.active,initFailed:value.initFailed,name:active?.name,rate:active?.rate,models:active?.models})
            }
            async function refresh(retried = false) {
              clearTimeout(retry)
              request?.abort()
              request = new AbortController()
              const {signal} = request
              try {
                const res = await ctx.connection.rpc.call('/api','relayGroups/run',{args:{input:{op:'get',sessionId}}},signal)
                if (signal.aborted) return
                if (!res.ok || !res.value || res.value.error) throw new Error()
                receive(sessionId,res.value)
              } catch {
                if (signal.aborted) return
                if (retried !== true) retry = setTimeout(() => refresh(true),1000)
                else setGroup({error:true})
              }
            }
            refresh()
            captions.add(receive)
            listeners.add(refresh)
            window.addEventListener('focus',refresh)
            return () => { clearTimeout(retry); request.abort(); captions.delete(receive); listeners.delete(refresh); window.removeEventListener('focus',refresh) }
          }, [sessionId])
          if (!group?.error && !group?.active && !group?.initFailed) return null
          const inactive = group.provider && group.provider !== provider.id
          const warning = group.error ? t('failure') : group.initFailed ? t('labelFailed') : !group.name ? t('deleted') : inactive || !group.models.includes(model.id) ? t('wrong') : ''
          const displayName = group.name && display(group)
          const text = group.initFailed ? t('labelFailed') : group.error ? t('unreadable') : !displayName ? t('deleted') : inactive ? `${t('inactive')}: ${displayName}` : displayName
          return h('span',{title:warning ? `${text} · ${warning}` : text,style:{maxWidth:'min(9em,25vw)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:warning ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)'}},` · ${warning ? '⚠ ' : ''}${text}`)
        }
        function ModelLabel({sessionId,provider,model,placement}) {
          const trigger = placement === 'trigger'
          const badge = model.badge && h('small',{style:{flexShrink:0,color:'var(--dsw-alias-label-secondary)'}},ctx.locale.resolveText(model.badge.text))
          return h('span',{style:{display:'inline-flex',alignItems:'baseline',gap:'0.25em',minWidth:0,maxWidth:'100%'}},
            trigger && badge, h('span',{style:{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}},model.name || model.id),
            trigger ? h(GroupName,{key:sessionId,sessionId,provider,model}) : badge)
        }
        const label = 'conversation.input.model.label'
        ctx.slots.inject(label, () => ctx.slots.register({name:label,locale:ns},ModelLabel))
        const pane = 'conversation.input.model.pane'
        ctx.slots.inject(pane, () => ctx.slots.register({ name: pane, key: 'relay-groups', locale: ns, inject }, Chat))
      },
    }
  },
})
