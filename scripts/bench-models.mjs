/**
 * Benchmarks candidate models against a realistic ask payload (5 chunks of
 * document text plus a question), reporting latency and token usage.
 * Usage: node scripts/bench-models.mjs [model ...]
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = Object.fromEntries(
  readFileSync(join(ROOT, '.env.local'), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()]
    }),
)

const MODELS = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['kimi-k2.6', 'kimi-k2.7-code-highspeed', 'kimi-k3']

// A chunk of roughly the size the chunker actually produces (~500 tokens).
const CHUNK = (
  'Cape Verde drew all three of their group matches: 0-0 with Spain in ' +
  'Atlanta, 2-2 with Uruguay, and 0-0 with Saudi Arabia. Three points and ' +
  'second place in Group H sent them into the Round of 32. They became the ' +
  'first debutant nation to reach the knockout rounds since Slovakia in ' +
  '2010, and the smallest nation ever to do so. Kevin Pina and Helio Varela ' +
  'scored the goals against Uruguay. '
).repeat(6)

const messages = [
  {
    role: 'system',
    content:
      'You answer questions about a document using ONLY the provided chunks. ' +
      'Be concise. After your answer output <sources>id,id</sources>.',
  },
  {
    role: 'user',
    content:
      'Document chunks:\n\n' +
      Array.from(
        { length: 5 },
        (_, i) => `<chunk id="c${i}" page="${i + 1}">\n${CHUNK}\n</chunk>`,
      ).join('\n\n') +
      '\n\nQuestion: How did Cape Verde do and why was it remarkable?',
  },
]

for (const model of MODELS) {
  const started = Date.now()
  try {
    const res = await fetch(`${env.OPENROUTER_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 1200,
        reasoning_effort: 'low',
      }),
    })
    const json = await res.json()
    const ms = Date.now() - started
    if (json.error) {
      console.log(`${model.padEnd(26)} ERROR ${json.error.message}`)
      continue
    }
    const u = json.usage ?? {}
    const answer = json.choices?.[0]?.message?.content ?? ''
    console.log(
      `${model.padEnd(26)} ${(ms / 1000).toFixed(1)}s  in=${u.prompt_tokens} out=${u.completion_tokens}  answer=${answer.length}ch`,
    )
  } catch (err) {
    console.log(`${model.padEnd(26)} FAILED ${err.message}`)
  }
}
