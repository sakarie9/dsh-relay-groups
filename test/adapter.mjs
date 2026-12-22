import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const root = process.env.DSH_INSTALL_DIR
const anchor = createRequire(join(root, 'package.json'))
const { PiAiAdapter } = await import(pathToFileURL(anchor.resolve('@deepseek-ai/dsh-llm-pi-ai')))
const original = 'fake-original'
export const provider = 'wire-local'
export const model = 'wire-test'

export async function makeAdapter(api, baseUrl, prepareHeaders, streamIdleTimeoutMs = 5000) {
  const protocol = await import(pathToFileURL(join(root, 'node_modules/@earendil-works/pi-ai/dist/api', `${api}.lazy.js`)))
  const streams = (protocol.openAICompletionsApi ?? protocol.openAIResponsesApi)()
  const descriptor = { id: model, name: model, api, provider, baseUrl, reasoning: false, input: ['text'], contextWindow: 8192, maxTokens: 512, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } }
  const piProvider = { id: provider, name: provider, baseUrl, auth: { apiKey: { name: provider, resolve: async ({credential}) => ({auth: {apiKey: credential.key}, source: provider}) } }, getModels: () => [descriptor],
    stream: (...args) => streams.stream(...args), streamSimple: (...args) => streams.streamSimple(...args) }
  const profiles = new Map([[provider, { piProvider, modelErrors: new Map(), configuredMaxTokens: new Map(), streamIdleTimeoutMs }]])
  return new PiAiAdapter({ profiles: () => profiles, auth: {}, resolveApiKey: async () => original, prepareHeaders })
}
