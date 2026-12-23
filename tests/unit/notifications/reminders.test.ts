import { describe, expect, it } from 'vitest'
import { dueReminders, nudgeDue, type ReminderDeadline, type ReminderSession } from '@/lib/reminders'

const at = (sast: string) => new Date(`${sast}+02:00`)
const deadline = (due: string): ReminderDeadline => ({
  id: 'd1',
  courseCode: 'ABC',
  title: 'Essay',
  dueAt: at(due).toISOString(),
  allDay: false,
})
const session = (over: Partial<ReminderSession>): ReminderSession => ({
  id: 's1',
  courseCode: 'ABC',
  sessionKey: '3',
  title: 'Topic',
  startsAt: at('2027-02-09T19:00:00').toISOString(),
  mode: 'online',
  prepared: true,
  ...over,
})
const keys = (now: string, d: ReminderDeadline[], s: ReminderSession[] = []) =>
  dueReminders(at(now), d, s).map((r) => r.key)

describe('deadline reminders', () => {
  const d = [deadline('2027-02-14T17:00:00')]
  it('go out 7, 2, 1 and 0 days before, in daytime only', () => {
    expect(keys('2027-02-07T09:00:00', d)).toEqual(['deadline:d1:7'])
    expect(keys('2027-02-09T09:00:00', d)).toEqual([])
    expect(keys('2027-02-12T09:00:00', d)).toEqual(['deadline:d1:2'])
    expect(keys('2027-02-14T06:30:00', d)).toEqual([])
    expect(keys('2027-02-14T07:05:00', d)).toEqual(['deadline:d1:0'])
    expect(keys('2027-02-14T17:01:00', d)).toEqual([])
  })
})

describe('lecture reminders', () => {
  it('sends one morning message, then one shortly before an online class', () => {
    expect(keys('2027-02-09T07:10:00', [], [session({})])).toEqual(['lectures:2027-02-09'])
    expect(keys('2027-02-09T18:10:00', [], [session({})])).toContain(`soon:s1:${session({}).startsAt}`)
    expect(keys('2027-02-09T19:01:00', [], [session({})])).toEqual([])
  })

  it('groups a full day on campus and mentions unread pre-reading', () => {
    const [r] = dueReminders(at('2027-02-06T07:00:00'), [], [
      session({ id: 'b', sessionKey: '4', mode: 'in_person', startsAt: at('2027-02-06T10:30:00').toISOString(), prepared: false }),
      session({ id: 'a', mode: 'in_person', startsAt: at('2027-02-06T08:00:00').toISOString() }),
    ])
    expect(r!.title).toBe('2 lectures today')
    expect(r!.body).toBe('08:00 ABC 3, 10:30 ABC 4. Pre-reading still to do.')
  })
})

describe('nudgeDue', () => {
  const n = { startOn: '2027-01-10', lastSentOn: null, everyDays: 1, remindHour: 17 }
  it('waits for its start day and hour', () => {
    expect(nudgeDue(n, at('2027-01-09T18:00:00'))).toBe(false)
    expect(nudgeDue(n, at('2027-01-10T16:59:00'))).toBe(false)
    expect(nudgeDue(n, at('2027-01-10T17:00:00'))).toBe(true)
  })
  it('repeats every so many days until done, once a day', () => {
    expect(nudgeDue({ ...n, lastSentOn: '2027-01-10' }, at('2027-01-10T18:00:00'))).toBe(false)
    expect(nudgeDue({ ...n, lastSentOn: '2027-01-10' }, at('2027-01-11T17:00:00'))).toBe(true)
    expect(nudgeDue({ ...n, lastSentOn: '2027-01-10', everyDays: 7 }, at('2027-01-14T17:00:00'))).toBe(false)
  })
  it('stays quiet at night', () => {
    expect(nudgeDue(n, at('2027-01-10T23:30:00'))).toBe(false)
  })
})
