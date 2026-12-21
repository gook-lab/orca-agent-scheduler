// Schedules that come from outside the panel. A bot or an agent that was asked for a schedule writes one
// JSON file into the inbox folder (~/.orca-agent-scheduler/inbox); the worker reads the folder at every
// check and keeps one schedule per item id. The folder is only read — the writer owns its files, and the
// last item applied per id is remembered in the plugin's storage instead (README "Inbox").
// An item marked `once` is not a schedule but one prompt: it goes out when its terminal is next idle, and
// the same memory is what keeps a file that stays in the folder from being sent a second time.
import { type LiveTerminal, type Schedule, type TerminalRef, blankSchedule, blankTerminal, nextAfter, sameTerminal, waitMinutesOf } from './engine'
import { parseCron } from './cron'
import { agentKind } from './screen'
import { firstLine } from './text'

/** Where the prompt should go: a workspace and an agent, since the writer has no terminal to point at. */
export type Target = {
  /** The workspace's folder (or a folder inside it), or its Orca id — the CLI's or the host's. */
  workspace: string
  /** claude · codex · gemini. */
  agent: string
  /** Narrows it to the terminal with this title; '' = any. */
  title: string
}

/** One file of the inbox, as the README gives the format. */
export type Item = {
  /** The writer's own id for this schedule — the same id again replaces, `deleted` removes. */
  id: string
  /** Who wrote it, as the panel shows it ('' = not said). */
  source: string
  name: string
  /** '' on a one-off. */
  cron: string
  prompt: string
  target: Target
  /** One prompt, sent when the terminal is next idle — no times (Schedule.once). */
  once: boolean
  /** Start a new conversation (Schedule.clearFirst). */
  newConversation: boolean
  /** Ask for a one-line result (Schedule.report). */
  askResult: boolean
  enabled: boolean
  /** How long a due run waits for the terminal, in minutes (Schedule.maxWaitMin); null = the usual 60. */
  maxWaitMinutes: number | null
  /** A one-off only: the ISO 8601 time after which it is not sent (Schedule.notAfter), kept as the file wrote
   *  it so that the same file reads the same; null = none. */
  notAfter: string | null
}

/** Why a file was passed by — worded by src/i18n.ts for the log and Settings. */
export type ProblemCode = 'unreadable' | 'json' | 'id' | 'name' | 'cron' | 'never' | 'prompt' | 'workspace' | 'agent' | 'maxWait' | 'notAfter' | 'duplicate'

export type Entry = { file: string } & ({ item: Item } | { remove: string } | { problem: ProblemCode })

/** The last thing applied per item id: the item, or that it was deleted. Kept in storage. */
export type Seen = Record<string, { item: Item } | { deleted: true }>

/** A row of the host's `workspace.list`. Its `id` is not the id a terminal carries: the CLI's terminal list
 *  names a worktree `<repo>::<folder>` while this list names it `identity:…` (Orca 1.4.278, seen live);
 *  only a folder workspace has the same id in both. So a worktree's terminals are found by its folder. */
export type Workspace = { id: string; kind: 'worktree' | 'folder'; name: string; path: string }

/** What a target is matched against. `terminals` is null when the list could not be read. */
export type Places = { workspaces: Workspace[]; terminals: LiveTerminal[] | null; home: string }

export const ID_MAX = 200

/** The id a schedule from the inbox gets here. */
export const inboxId = (id: string): string => `inbox-${id}`

/** No terminal yet — a schedule that came in before a terminal matched its target. */
export const unbound = (t: Pick<TerminalRef, 'handle' | 'leafId'>): boolean => !t.handle && !t.leafId

const text = (v: unknown): string => (typeof v === 'string' ? v : '')
const record = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const trimSlash = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path)
const lastPart = (path: string): string => path.split('/').filter(Boolean).pop() ?? path
/** An ISO 8601 date and time — `Date.parse` alone takes forms that differ between engines. Without a zone it
 *  is this computer's local time, as `cron` is. */
const isoTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/
/** The file's `notAfter` if it is a time this can read, or null. */
const timeText = (v: unknown): string | null => (typeof v === 'string' && isoTime.test(v.trim()) && Number.isFinite(Date.parse(v.trim())) ? v.trim() : null)
/** A one-off still to go out — not yet sent, so the writer may still correct it. */
const waiting = (s: Schedule): boolean => s.once && s.pendingSince !== null && s.sentAt === null
/** The folder in a worktree id as the CLI gives it (`<repo>::<folder>`); '' for any other id. */
const folderIn = (id: string): string => (id.includes('::') ? trimSlash(id.slice(id.indexOf('::') + 2)) : '')
/** The terminal is in that workspace — by id for a folder workspace, by folder for a worktree. */
const inWorkspace = (t: LiveTerminal, w: Workspace): boolean => t.workspaceId === w.id || (!!w.path && folderIn(t.workspaceId) === trimSlash(w.path))
/** The workspace as a terminal line names it (src/worker.ts terminalOptions): a folder workspace by its
 *  name, a worktree by its folder. */
const shown = (w: Workspace): string => (w.kind === 'folder' ? w.name : lastPart(trimSlash(w.path)) || w.name)

/** An item read field by field, or what is wrong with it. `now` decides whether its times ever come. */
export function itemFrom(value: unknown, now: number): Item | ProblemCode {
  const v = record(value)
  const id = text(v?.id).trim()
  if (!v || !id || id.length > ID_MAX) return 'id'
  const once = v.once === true
  const prompt = text(v.prompt)
  // A one-off may go unnamed, as Send once in the panel: the first line of its prompt names it.
  const name = text(v.name).trim() || (once ? firstLine(prompt) : '')
  if (!name) return once ? 'prompt' : 'name'
  const cron = once ? '' : text(v.cron).trim()
  if (!once && !parseCron(cron)) return 'cron'
  if (!once && nextAfter(cron, now) === null) return 'never'
  if (!prompt.trim()) return 'prompt'
  const t = record(v.target)
  const workspace = trimSlash(text(t?.workspace).trim())
  if (!workspace) return 'workspace'
  const agent = agentKind(text(t?.agent).trim())
  if (!agent) return 'agent'
  // Left out or null is the usual limit; anything else must be one the panel could save.
  const maxWaitMinutes = v.maxWaitMinutes === undefined || v.maxWaitMinutes === null ? null : waitMinutesOf(v.maxWaitMinutes)
  if (maxWaitMinutes === null && v.maxWaitMinutes !== undefined && v.maxWaitMinutes !== null) return 'maxWait'
  // A send-by time belongs to one prompt. On a schedule it would read as an end date, which nothing here
  // keeps — so the file is passed by rather than run forever against what its writer meant.
  const notAfter = v.notAfter === undefined || v.notAfter === null ? null : timeText(v.notAfter)
  if (v.notAfter !== undefined && v.notAfter !== null && (notAfter === null || !once)) return 'notAfter'
  return {
    id,
    source: text(v.source).trim().slice(0, 60),
    name,
    cron,
    prompt,
    target: { workspace, agent, title: text(t?.title).trim() },
    once,
    // A one-off carries on the conversation in that terminal, as Send once does — a file cannot make it
    // erase one — and has no switch: it goes out, or its writer marks it deleted.
    newConversation: !once && v.newConversation === true,
    // On unless the file says no — as a new schedule in the form; a one-off asks only when the file says
    // so, as Send once.
    askResult: once ? v.askResult === true : v.askResult !== false,
    enabled: once || v.enabled !== false,
    maxWaitMinutes,
    notAfter
  }
}

/** The folder's files as entries, in file-name order. `text` is null for what is not a plain file of a
 *  sane size. An id in two files counts once — the first file's. */
export function entriesFrom(files: { file: string; text: string | null }[], now: number): Entry[] {
  const ids = new Set<string>()
  return [...files]
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
    .map(({ file, text: body }): Entry => {
      if (body === null) return { file, problem: 'unreadable' }
      let value: unknown
      try {
        value = JSON.parse(body)
      } catch {
        return { file, problem: 'json' }
      }
      const v = record(value)
      const id = text(v?.id).trim()
      if (!v || !id || id.length > ID_MAX) return { file, problem: 'id' }
      if (ids.has(id)) return { file, problem: 'duplicate' }
      ids.add(id)
      if (v.deleted === true) return { file, remove: id }
      const item = itemFrom(v, now)
      return typeof item === 'string' ? { file, problem: item } : { file, item }
    })
}

/** What storage holds, read as loosely as the schedules are. */
export function seenFrom(value: unknown): Seen {
  const out: Seen = {}
  for (const [id, v] of Object.entries(record(value) ?? {})) {
    const r = record(v)
    if (r?.deleted === true) out[id] = { deleted: true }
    else {
      // Its times may have passed since — it is still what was applied.
      const item = itemFrom(r?.item, 0)
      if (typeof item !== 'string') out[id] = { item }
    }
  }
  return out
}

/**
 * The terminal a target names: the one terminal in that workspace running that agent (with that title,
 * when one is given). None, or more than one, and the reference comes back without a terminal — the card
 * then asks the person to pick. Nothing is guessed between two: with "Start a new conversation" the wrong
 * guess would erase a conversation.
 */
export function terminalFor(target: Target, places: Places): TerminalRef {
  const asked = target.workspace
  // A worktree id from the CLI holds its folder; `~` is the home folder.
  const path = folderIn(asked) || trimSlash(asked === '~' || asked.startsWith('~/') ? `${places.home}${asked.slice(1)}` : asked)
  let held = places.workspaces.filter((w) => w.id === asked || (w.path && trimSlash(w.path) === path))
  if (held.length === 0) {
    // A writer inside a subfolder gives its own folder: the workspace that holds it, the deepest one.
    const around = places.workspaces.filter((w) => w.path && path.startsWith(`${trimSlash(w.path)}/`))
    const deepest = Math.max(0, ...around.map((w) => trimSlash(w.path).length))
    held = around.filter((w) => trimSlash(w.path).length === deepest)
  }
  const kind = agentKind(target.agent)
  const title = target.title.toLowerCase()
  const fits = (places.terminals ?? []).flatMap((t) => {
    const w = held.find((x) => inWorkspace(t, x))
    return w && agentKind(t.agent) === kind && (!title || t.title.trim().toLowerCase() === title) ? [{ t, w }] : []
  })
  if (fits.length !== 1) {
    return { ...blankTerminal(), title: target.title, agent: target.agent, workspaceId: held[0]?.id ?? '', workspace: held[0] ? shown(held[0]) : lastPart(path) }
  }
  const [{ t, w }] = fits
  // Named as the panel names an open terminal's workspace: by the host's name where the ids agree.
  return { handle: t.handle, title: t.title, agent: t.agent as string, workspaceId: t.workspaceId, workspace: t.workspaceId === w.id ? w.name : shown(w), tabId: t.tabId, leafId: t.leafId }
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

export type SyncResult = { list: Schedule[]; seen: Seen; added: Schedule[]; log: string[] }

/**
 * Brings the schedules in line with the inbox. Schedules already in `list` are changed in place.
 *
 * - An item whose id is new adds a schedule; one that reads the same as last time does nothing, so what a
 *   person edited — or deleted — in the panel stands until the writer changes the file.
 * - A changed item replaces only the fields whose value in the file changed. A field the writer left as it
 *   was keeps the person's edit.
 * - `deleted` removes the schedule.
 * - A schedule still without a terminal takes the one its target names once exactly one is open.
 * - A one-off (`once`) is queued when its id is new, and that id is then spent: while it still waits the
 *   writer's next write corrects it, after that a changed file does nothing — it is never sent twice.
 *
 * `places` is asked for only when a target has to be matched.
 */
export async function sync(list: Schedule[], seen: Seen, entries: Entry[], places: () => Promise<Places>, now: number): Promise<SyncResult> {
  let out = list
  const next: Seen = { ...seen }
  const added: Schedule[] = []
  const log: string[] = []
  const from = (s: Schedule): string => s.source?.by || 'inbox'

  for (const e of entries) {
    if ('problem' in e) continue
    if ('remove' in e) {
      const prev = next[e.remove]
      if (prev && 'deleted' in prev) continue
      const had = out.find((s) => s.source?.id === e.remove)
      if (had) {
        out = out.filter((s) => s !== had)
        log.push(`${had.name}: removed by ${from(had)} (${e.file})`)
      }
      next[e.remove] = { deleted: true }
      continue
    }
    const { item } = e
    const prev = next[item.id]
    const before = prev && 'item' in prev ? prev.item : null
    if (before && same(before, item)) continue
    const s = out.find((x) => x.source?.id === item.id)
    if (item.once || s?.once) {
      if (!s && !before?.once) {
        const fresh: Schedule = {
          ...blankSchedule(inboxId(item.id)),
          name: item.name,
          terminal: terminalFor(item.target, await places()),
          cron: '',
          prompt: item.prompt,
          report: item.askResult,
          ...(item.maxWaitMinutes !== null ? { maxWaitMin: item.maxWaitMinutes } : {}),
          ...(item.notAfter !== null ? { notAfter: Date.parse(item.notAfter) } : {}),
          once: true,
          // Due from the moment it is read: it goes out once the terminal is idle, or is given up like any
          // run that waited too long.
          pendingSince: now,
          source: { id: item.id, by: item.source }
        }
        out = [...out, fresh]
        // Already past its time: it stays as a skipped record (the next check gives it up), and the "queued"
        // notification would announce a prompt that is not going out.
        const stale = fresh.notAfter !== undefined && now > fresh.notAfter ? ' — already past its notAfter, not sent' : ''
        if (!stale) added.push(fresh)
        log.push(`${fresh.name}: one-off from ${from(fresh)} (${e.file})${unbound(fresh.terminal) ? ' — no terminal yet' : ` → ${fresh.terminal.title}`}${stale}`)
      } else if (s && item.once && waiting(s)) {
        // Nobody edits a one-off in the panel, so the file's word is taken whole.
        s.name = item.name
        s.prompt = item.prompt
        s.report = item.askResult
        if (item.maxWaitMinutes === null) delete s.maxWaitMin
        else s.maxWaitMin = item.maxWaitMinutes
        if (item.notAfter === null) delete s.notAfter
        else s.notAfter = Date.parse(item.notAfter)
        if (!before || !same(before.target, item.target)) {
          const ref = terminalFor(item.target, await places())
          if (!sameTerminal(ref, s.terminal)) s.terminal = ref
        }
        s.source = { id: item.id, by: item.source }
        log.push(`${s.name}: one-off updated by ${from(s)} (${e.file})`)
      } else {
        // Sent, on its way, or cancelled here — or the id belongs to a schedule. Remembered all the same,
        // so this is said once and not at every check.
        const why = s && s.once !== item.once ? `its id is taken by a ${s.once ? 'one-off' : 'schedule'}` : 'a one-off is sent once per id'
        log.push(`${s?.name ?? item.name}: ${e.file} changed, nothing done — ${why}`)
      }
      next[item.id] = { item }
      continue
    }
    if (!s) {
      const fresh: Schedule = {
        ...blankSchedule(inboxId(item.id)),
        name: item.name,
        terminal: terminalFor(item.target, await places()),
        cron: item.cron,
        prompt: item.prompt,
        enabled: item.enabled,
        clearFirst: item.newConversation,
        report: item.askResult,
        ...(item.maxWaitMinutes !== null ? { maxWaitMin: item.maxWaitMinutes } : {}),
        nextRunAt: item.enabled ? nextAfter(item.cron, now) : null,
        source: { id: item.id, by: item.source }
      }
      out = [...out, fresh]
      added.push(fresh)
      log.push(`${fresh.name}: added by ${from(fresh)} (${e.file})${unbound(fresh.terminal) ? ' — no terminal yet' : ` → ${fresh.terminal.title}`}`)
    } else {
      const changed = (k: keyof Item): boolean => !before || !same(before[k], item[k])
      // Its end is read off the terminal it was sent to — the file is applied once the run has ended.
      if (changed('target') && s.sentAt !== null) continue
      if (changed('name')) s.name = item.name
      if (changed('prompt')) s.prompt = item.prompt
      if (changed('newConversation')) s.clearFirst = item.newConversation
      if (changed('askResult')) s.report = item.askResult
      if (changed('maxWaitMinutes')) {
        if (item.maxWaitMinutes === null) delete s.maxWaitMin
        else s.maxWaitMin = item.maxWaitMinutes
      }
      if (changed('cron')) s.cron = item.cron
      if (changed('enabled')) {
        s.enabled = item.enabled
        if (!s.enabled) {
          s.pendingSince = null
          s.waitNote = null
        }
      }
      if (changed('cron') || changed('enabled')) s.nextRunAt = s.enabled ? nextAfter(s.cron, now) : null
      if (changed('target')) {
        const ref = terminalFor(item.target, await places())
        if (!sameTerminal(ref, s.terminal)) {
          s.terminal = ref
          // A /clear typed into the old terminal says nothing about the new one.
          s.clearedFor = null
        }
      }
      s.source = { id: item.id, by: item.source }
      log.push(`${s.name}: updated by ${from(s)} (${e.file})`)
    }
    next[item.id] = { item }
  }

  for (const s of out) {
    const last = s.source ? next[s.source.id] : undefined
    // A one-off that has ended is a record of what happened; only one still to go out looks for a terminal.
    if (!last || !('item' in last) || !unbound(s.terminal) || (s.once && !waiting(s))) continue
    const ref = terminalFor(last.item.target, await places())
    if (unbound(ref)) continue
    s.terminal = ref
    log.push(`${s.name}: found its terminal → ${ref.title}`)
  }

  // A file that could not be read may be the one an id here belongs to — forget ids only on a clean read.
  // Forgotten too early, a schedule a person deleted in the panel would come back with the next read.
  if (!entries.some((e) => 'problem' in e)) {
    const filed = new Set(entries.map((e) => ('item' in e ? e.item.id : 'remove' in e ? e.remove : '')))
    for (const id of Object.keys(next)) if (!filed.has(id) && !out.some((s) => s.source?.id === id)) delete next[id]
  }
  return { list: out, seen: next, added, log }
}
