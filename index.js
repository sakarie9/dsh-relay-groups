import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { rememberEffort } from './effort.js'
import { createRelay } from './core.js'

// Use the running host's Cordis identity, never a bundled second copy.
import { realpathSync } from 'node:fs'
const host = createRequire(process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR,'package.json') : realpathSync(process.argv[1]))
const { TypertRemoteService,Remote } = await import(pathToFileURL(host.resolve('@deepseek-ai/dsh-typert-protocol')))
// Preserve the public run(input) signature for Gateway source discovery.
const init = []
export default class RelayGroups extends TypertRemoteService {
  static inject = ['credentials','settings','agents','llm','agentDefaultModel']
  constructor(ctx) {
    super(ctx,'relayGroups')
    for (const fn of init) fn.call(this)
    this.relay = createRelay(ctx)
    ctx.on('session/created',this.relay.created)
    rememberEffort(ctx)
    ctx.on('llm/stream',this.relay.stream)
    ctx.on('llm-pi-ai/request-headers',this.relay.headers)
  }
  run(input) { return this.relay.run(input) }
}
Remote(RelayGroups.prototype.run,{kind:'method',name:'run',static:false,private:false,addInitializer:fn => init.push(fn)})
