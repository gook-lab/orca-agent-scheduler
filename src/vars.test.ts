import { assert, test } from 'orca/testing'
import { fillPrompt, flatten, usedVars, VAR_MAX } from './vars'

const now = new Date(2026, 10, 25, 7, 5).getTime()

test('names this version does not know, and text that only looks like one, stay as typed', () => {
  assert.equal(fillPrompt('{{nope}} {{ date }} {date} {{Date}}', { now, history: [] }), '{{nope}} 2026-11-25 {date} {{Date}}')
})

test('an empty value takes the text after |, or stays empty', () => {
  const c = { now, history: [] }
  assert.equal(fillPrompt('[{{last_result| none yet }}] [{{last_link}}] [{{last_run|-}}]', c), '[none yet] [] [-]')
})

test('last_result and last_link come from one run — the newest with a result line', () => {
  const history = [
    { at: now - 1000, status: 'success' as const, tookMs: 500 },
    { at: now - 9000, status: 'success' as const, tookMs: 500, summary: 'old', link: 'https://a.example/' },
    { at: now - 99000, status: 'success' as const, tookMs: 500, summary: 'older', link: 'https://b.example/' }
  ]
  assert.equal(fillPrompt('{{last_result}} {{last_link}}', { now, history }), 'old https://a.example/')
})

test('last_status is how that same run ended, in the words of the result line', () => {
  const run = (status: 'success' | 'failed' | 'skipped' | 'aborted') => [
    // Newer, and without a result line: a run that never went out, and one whose agent wrote none.
    { at: now - 500, status: 'skipped' as const, note: { code: 'waitedOut' as const } },
    { at: now - 1000, status: 'done' as const, tookMs: 500 },
    { at: now - 9000, status, tookMs: 500, summary: 'told' }
  ]
  const fill = (history: ReturnType<typeof run>) => fillPrompt('{{last_status|first run}}: {{last_result}}', { now, history })
  assert.equal(fill(run('success')), 'ok: told')
  assert.equal(fill(run('failed')), 'failed: told')
  assert.equal(fill(run('skipped')), 'skipped: told')
  assert.equal(fill(run('aborted')), 'stopped: told', 'a turn that was stopped stays so, whatever its line said')
  assert.equal(fillPrompt('{{last_status|first run}}', { now, history: run('success').slice(0, 2) }), 'first run')
})

test('a result line without a summary is still the newest line — status and link are its own, the result is empty', () => {
  const history = [
    { at: now - 1000, status: 'failed' as const, tookMs: 500, summary: '', link: 'https://new.example/' },
    { at: now - 9000, status: 'success' as const, tookMs: 500, summary: 'old', link: 'https://old.example/' }
  ]
  const fill = (prompt: string) => fillPrompt(prompt, { now, history })
  assert.equal(fill('{{last_status}} · {{last_result|no summary}} · {{last_link}}'), 'failed · no summary · https://new.example/')
  assert.equal(fill('[{{last_result}}]'), '[]', "not the older run's words under the newer run's status")
})

test('a long or multi-line value becomes one bounded line', () => {
  assert.equal(flatten(' a \n\n b\r\nc '), 'a; b; c')
  const long = fillPrompt('{{precheck}}', { now, history: [], precheck: 'x'.repeat(VAR_MAX + 50) })
  assert.equal(long.length, VAR_MAX)
  assert.ok(long.endsWith('…'))
})

test('usedVars lists the known names once', () => {
  assert.deepEqual(usedVars('{{precheck}} {{precheck|x}} {{nope}} {{date}}'), ['precheck', 'date'])
})
