import { assert, test } from 'orca/testing'
import { cronOfDraft, type Draft, draftOfCron, emptyDraft, waitOfDraft } from './draft'

const drafts: [string, Partial<Draft>][] = [
  ['default weekdays at 09:00', {}],
  ['every day at two times', { day: 'everyDay', times: ['08:00', '12:30'] }],
  ['picked days, four times in one minute', { day: 'pick', picked: [1, 3, 5], times: ['07:15', '09:15', '12:15', '18:15'] }],
  ['weekends every 30 minutes all day', { day: 'weekends', repeat: true, allDay: true, every: '30' }],
  ['every 15 minutes between two clocks', { day: 'weekdays', repeat: true, every: '15', from: '09:00', to: '18:00' }],
  ['picked dates', { day: 'dates', dates: ['2099-03-01', '2099-03-14'], times: ['10:00'] }],
  ['cron as written', { day: 'cron', cron: '0 9 * * 1-5' }]
]

test('초안 → cron → 초안 → cron 은 같은 식을 낸다', () => {
  for (const [name, patch] of drafts) {
    const first = cronOfDraft({ ...emptyDraft(), ...patch }, 'en')
    assert.ok('cron' in first, `${name}: a draft that cannot be saved is not round-tripped`)
    const again = cronOfDraft({ ...emptyDraft(), ...draftOfCron(first.cron) }, 'en')
    assert.deepEqual(again, first, name)
  }
})

test('기다리는 한도 칸: 비면 보내지 않고, 5~720 의 정수만 받는다', () => {
  const of = (maxWait: string) => waitOfDraft({ ...emptyDraft(), maxWait }, 'en')
  assert.deepEqual(of(''), {})
  assert.deepEqual(of('  '), {})
  assert.deepEqual(of(' 180 '), { maxWaitMin: 180 })
  assert.deepEqual(of('5'), { maxWaitMin: 5 })
  assert.deepEqual(of('720'), { maxWaitMin: 720 })
  for (const wrong of ['4', '721', '90.5', '1e2', '0x10', '-30', 'two hours']) assert.deepEqual(of(wrong), { error: 'The wait limit is 5–720 minutes' }, wrong)
  assert.deepEqual(waitOfDraft({ ...emptyDraft(), maxWait: '4' }, 'ko'), { error: '기다리는 한도는 5~720분입니다' })
})
