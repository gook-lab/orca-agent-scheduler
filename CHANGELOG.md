# Changelog

Versions are tags (`vX.Y.Z`); `orca plugin update gook-lab.agent-scheduler` moves to the newest one. Each version's notes are also a [release](https://github.com/gook-lab/orca-agent-scheduler/releases), with a summary in Korean.

## 0.18.0 — 2026-12-21

A one-off from the inbox can say when it stops making sense.

- **Inbox: a one-off can say when it stops making sense.** `"notAfter"` on a `"once": true` file is an ISO 8601 time (`2026-12-02T10:14+09:00`; without a zone, the computer's local time). Past it the prompt is not sent, however free the terminal is: a waiting one is dropped at that time instead of at the end of its wait limit, and one read after it — a file written while Orca was closed, read days later when Orca starts — becomes the skipped record at the next check, without a "queued" notification. Until now the 60-minute limit counted from when the file was read, so such a file went out as if it had just been written. The record reads `Past its notAfter time — not sent`, grey like a precheck's no rather than orange like a run that waited out. A correction while the prompt waits takes the new time, or removes it. On a schedule, or as anything but such a time, the file is passed by and named in Settings.
- `orca plugin test` (281 tests), `orca plugin check` and `tsc`. Not tried in a running Orca.

## 0.17.0 — 2026-12-10

A schedule's wait limit is set in the form.

- **The form sets the wait limit.** Under **Wait limit**, how many minutes a due run waits for its terminal before it is skipped — 5 to 720, empty for the usual 60. Until now only an inbox file could set it (0.15.0). A number out of range, or `90.5`, keeps Create off and says why, as a missing time does. Editing a schedule that has a limit opens the field with it, and emptying it brings back 60. An opened card names a limit other than 60 in its rule line — `Weekdays 09:00 · waits up to 180 min`. Send once has no such field.
- `orca plugin test` (275 tests), `orca plugin check` and `tsc`. Not tried in a running Orca.

## 0.16.0 — 2026-12-09

A bot can leave one prompt for the conversation already open, sent once.

- **Inbox: one prompt, sent once.** A file with `"once": true` and no `cron` is not a schedule but a single prompt for the conversation already open in that terminal — Send once, written by a bot or another agent. It is due from the check that reads it, goes out under the usual idle check (the full minute of stillness, not the five seconds of a press), and stays as a sent record under its terminal with `From Orca bot · inbox`; a notification says it came in. `name` may be left out (the first line of the prompt), `askResult` is off unless the file says `true`, and `cron`, `newConversation` and `enabled` are not read — a file cannot make a one-off send `/clear`.
- **An `id` is sent once.** The file may stay in the folder: what was applied is remembered, as for schedules. While the prompt still waits, the writer's next write corrects it; once it went out, a changed file does nothing, and — unlike a schedule — does not bring back a record deleted in the panel. `"deleted": true` cancels a waiting one. The `id` is free again when both the file and the record are gone.
- **An `id` is a schedule or a one-off, not both.** A file that switches is passed by, with a line in the log.
- **`maxWaitMinutes` too.** A one-off waits for its terminal as long as the file says, 5 to 720 minutes, as a schedule from the inbox does (left out or `null` = 60); a correction while it still waits takes the new limit.
- **Panel.** A sent record that came from the inbox names its writer, the search finds it by that name, and Settings → Inbox counts schedules only.
- `orca plugin test` (272 tests) and `orca plugin check` (the `inbox` scenario now holds one such record). Not tried in a running Orca before this version — no one-off has been sent into a real terminal yet.

## 0.15.0 — 2026-12-09

A schedule can wait longer, or less, than an hour, and a folded terminal stays folded.

- **A schedule can wait longer, or less, than an hour.** A due run that could not go out for 60 minutes was skipped, whatever the schedule: a morning report into a terminal whose agent worked through the night was given up while the agent was still busy, and a schedule every 30 minutes held its waiting run past the next two, which then ended as one skip. A schedule now has its own limit, a whole number of minutes from 5 to 720 — for now written by an inbox file as `maxWaitMinutes` (left out or `null` = 60; anything else is passed by and named in Settings). The record says the limit it used up — `Waited 180 min: agent is working`; older records still read 60 — and a run sent after a check that did not happen is marked late only past it. Edit and Duplicate keep the limit; the form does not show it yet.
- **A folded terminal stays folded.** The chevron on a terminal line folded its block for as long as the panel was open; closing the panel or restarting Orca opened every block again, so a list kept short by hand came back long. Which blocks are folded is now kept in the plugin's storage, by the terminal's pane, which Orca keeps across a restart. A terminal whose schedules are all gone is dropped from what is kept the next time a block is folded or opened. Saving a schedule or a one-off send still opens the block it went to, and that block stays open next time too.
- `orca plugin test` (262 tests) and `orca plugin check`. Neither change was tried in a running Orca before this version.

## 0.14.1 — 2026-12-02

A prompt can say how the last run ended, and terminals in the list stand apart.

- **`{{last_status}}`.** A prompt could carry the last result line's summary and link, but not how that run ended — `Carry on from {{last_result}}` read the same after a run the agent called failed as after one it called ok. `{{last_status}}` is `ok`, `failed` or `skipped`, the line's own words, from the same run as `{{last_result}}` and `{{last_link}}`; a turn that itself failed or was stopped reads `failed` or `stopped`, as its card does. Empty until a run has written a line, so `{{last_status|first run}}` works as for the others. The form's hint under the prompt lists it, and `Goes out as: …` fills it.
- **A result line without a summary is still the last result.** An agent that ended with `[result k3f9 failed] [end]` — a status and no words — had its status on the card, but `{{last_status}}`, `{{last_result}}` and `{{last_link}}` passed that run over and filled in from an older one: the next prompt read `ok: Merged 2 PRs` after a run that failed. A record now keeps the empty summary of such a line, so the three come from it — the status and the link its own, `{{last_result}}` empty (or the text after `|`). Runs recorded before this stay as they were.
- **More room between terminals.** In the Schedules tab a folded terminal is its line and one line of text under it (`2 schedules · next tomorrow 07:30`), and the space above that text was close to the space below it — the text read as loose between two terminals. The blocks now stand further apart than the lines of one block; the badges above the list keep their distance.
- `orca plugin test` (251 tests) and `orca plugin check`. The spacing was not looked at on screen before this version.

## 0.14.0 — 2026-11-27

A schedule can come from outside the panel.

- **Inbox.** A bot or an agent adds a schedule by writing one JSON file into `~/.orca-agent-scheduler/inbox/` — name, cron, prompt, **Start a new conversation**, **Ask for a one-line result**, and its own `id`. The worker reads the folder at every check; the schedule is in the panel within 30 seconds, with a notification, switched on unless the file says `"enabled": false`. The same `id` again replaces, `"deleted": true` removes. The folder is only read: what was last applied is remembered in the plugin's storage. A folder, because nothing else reaches an installed plugin from outside (Orca 1.4.278: `plugin.request` answers the plugin's own panel only, and `orca plugin dev request` refuses installed plugins).
- **A workspace and an agent in place of a terminal.** The writer has no terminal to point at, so the file says `"target": { "workspace": "/Users/me/code/app", "agent": "claude" }` — a folder inside the workspace or the Orca workspace id will do, and `title` narrows it. Exactly one open terminal that fits: the schedule goes on it. None, or more than one: it arrives without a terminal, its card says which one it waits for with **Pick a terminal**, and it takes the terminal by itself once exactly one fits. Nothing is guessed between two.
- **A person's edit and the writer's next write.** An unchanged file does nothing, so what you edited — or deleted — in the panel stays. A changed file replaces only the fields whose value changed in it: rename the schedule here, and a new time from the writer leaves your name. A schedule you deleted comes back only when the writer changes the file.
- **The card names the writer.** `From Orca bot · inbox` in grey on a schedule that came from the folder, folded or open; the search finds it by that name, and Edit says what the writer's next write will replace.
- **Settings → Inbox** shows the folder, how many schedules came from it, and the files of the last check that could not be used, each with the reason (`review.json — "cron" not understood`). The log says the same once.
- **A precheck is not taken from a file.** It is a command run in your shell, so it stays something typed in the panel.
- **Fixed on the way:** two schedules with no terminal counted as being on the same terminal (an empty handle equals an empty handle). No schedule made in the panel could be in that state; one from the inbox can.
- **README** has the file format, the rules above, and an example for the Orca bot, which writes the schedule of an automation it creates into the inbox as well. Permissions and the approval text say that the worker reads this folder.
- **Checked live** on Orca 1.4.278, loaded as a development plugin beside the installed one: a file written into the folder was a schedule 13 s later, on the Claude Code terminal its workspace, agent and title named; written again without the title — four Claude Code terminals in that workspace — it lost its terminal and asked for one to be picked; with the title back it took the terminal again (16 s); `"deleted": true` removed it at the next check (30 s). Its time was set years ahead, so nothing was sent.
- **Found by that check:** the host's workspace list and the CLI's terminal list name a worktree differently (`identity:…` against `<repo>::<folder>`), so the first try matched no terminal. A worktree's terminals are now found by its folder; a folder workspace has one id in both lists. The card's line for a schedule without a terminal also read as if none were open when several were — it now says `No single Claude Code terminal to send to in app (none open, or several)`.
- Also `orca plugin test` (245 tests) and `orca plugin check` (a new `inbox` scenario). Not yet tried with a real bot as the writer.

## 0.13.1 — 2026-11-25

A precheck can be tried from the form, and the prompt shows how it will go out.

- **The precheck runs in your login shell, as the README said.** Orca's worker has no `$SHELL`, so 0.13.0 ran the command in `/bin/sh` (seen on Orca 1.4.274: `/bin/sh: ghh: command not found`). It now uses the account's shell (`zsh` on a Mac), as a login shell, so `PATH` is the one your terminal has.
- **A command that did not exit 0 is told by its error output.** The card's line took what the command printed on stdout first, so `echo checking…; gh pr list` that failed read `checking…`. When the exit is not 0, stderr now comes first; when it is 0, stdout, as `{{precheck}}` wants.
- **Try it now.** Under the precheck command, a button runs it as a check would — in the picked terminal's workspace folder — and says what the run would do: `Exit 0 — this run would go out (ran in ~/code/toy)`, skipped or failed with the reason, and what it printed. Nothing is sent or saved. An answer about a command goes away when the command is edited.
- **Prompt preview.** A prompt with variables shows `Goes out as: …` under it, filled from this schedule's history; `{{precheck}}` holds what Try it now printed.
- **The result option warns about a set reply.** A prompt that asks for a set reply and nothing else can make the agent leave the result line out — Claude Code (Haiku) did, while 0.13.0 was checked. The option's hint says so.

## 0.13.0 — 2026-11-25

A schedule can pick up where its last run left off, and can ask a command whether to go out at all.

- **Prompt variables.** `{{date}}`, `{{time}}`, `{{last_run}}`, `{{last_result}}`, `{{last_link}}` and `{{precheck}}` are filled in when the prompt goes out; `{{last_result|none}}` uses the text after `|` when there is no value. A value goes in as one line (its lines joined with `; `) — a line break could reach the agent's input box as Enter and send half the prompt — and is cut at 2,000 characters. The saved prompt keeps its variables. The form lists them under the prompt, and says so when `{{precheck}}` has no command to fill it.
- **Precheck.** A shell command under **Precheck** in the form runs once the terminal is free, just before the prompt (and before `/clear`): exit 0 sends, and what it printed is `{{precheck}}`; another exit skips the run in grey, with the code and the command's last line on the card (`Precheck said no: exit 1 — no open pull requests`). A command that cannot run — exit 126 or 127, over 30 seconds, no shell — fails the run with a notification, since a typo is not a no. It runs in your login shell, in the terminal's workspace folder when that folder is on this computer.
- **Checked live** on Orca 1.4.274 with Claude Code (Haiku): the precheck ran in a folder workspace's folder with Homebrew's `gh` on `PATH`, its three lines arrived as one; `exit 1` left the terminal untouched; the next run's `{{last_result}}` held the summary the agent had written the run before.
- **README** says where the plugin differs from Orca's own Automations, which start a session per run, and has sections for both features.

## 0.12.11 — 2026-11-19

The README and the pictures are brought up to date. No change in behaviour.

- **The pictures show the panel as it is now.** The two in the README and the plugin page's cover and screenshots were those of 0.12.1: they still showed the two lines above the list (removed in 0.12.5), the ☆ on every terminal line (removed in 0.12.7) and the workspace ahead of the terminal's title (reversed in 0.12.9).
- **README states what it had left out.** A schedule keeps its terminal while its run is going. A time range stays within one day — one that passes midnight is two schedules. A schedule's history is its newest 30 runs. Permissions lists every case that shows a notification, and says that the plugin makes no network request of its own. `orca plugin uninstall` stands beside the update command, and the licence has its own line.
- **Plainer wording.** Sixteen idioms are replaced (`now and then` → `occasionally`, `as ever` → `still`, `the way out` → `the next step`), the update command is given once instead of twice, and the CLI's path is written one way.

## 0.12.10 — 2026-11-18

Orange is for a run a person may want to look at.

- **`Skipped` no longer warns when the agent only had nothing to do.** Two things end as Skipped: an agent whose result line says there was nothing to do, and a run the plugin gave up because its terminal was not free for 60 minutes. Both were an orange `–`, and after an ordinary morning two of four cards stood orange. The agent's own skip is now grey — a plain word on a folded card, a pill with a line around it when opened — and orange is left to the run that never went out.
- **A folded card says why a run never went out, or how it was lost.** Under the result it showed one line of what the agent wrote, and nothing when the agent wrote nothing: a run given up after an hour read `Skipped today 13:03`, like an agent's skip, and a failed send only `Failed`. That line now falls back on what the plugin knows — `Waited 60 min: agent is working`, `Send failed: …`, `/clear failed: …`, `Terminal closed — result unknown`, `Did not finish within 6 hours`.
- **A run of under a minute says its seconds.** A 17-second run read `took 0 min`; it reads `took 17 s`. From a minute on, minutes as before.
- **A title is no longer cut beside empty room.** On a terminal line the title had up to two thirds of the room for words whatever stood next to it, so beside a four-letter workspace a long title ended in … with a quarter of the line empty (2 of 10 lines at 380 px and 4 of 10 at 280 px, on a panel with ten terminals). Now the shorter of the two keeps its width — the workspace up to a third, the title up to two thirds — and the other takes what is left. Which is shorter is judged by letters, with Hangul, kana and CJK counting double. Checked at 280, 380 and 520 px.

## 0.12.9 — 2026-11-18

A block reads as what it is: one terminal.

- **The terminal's title leads its line; the workspace follows in grey.** The line used to start with the workspace in bold and the title after it in grey. A block is one terminal with its schedules, but read that way it looked like a project — and Send once on it like a button that sends to every terminal in that project. It sends to that one terminal, and nothing in the plugin sends to several at once. The order is now that of the form's terminal list: title, then workspace. A terminal with no title shows its workspace alone.
- **A long title ends in … instead of running over the buttons.** The name on the line was a button — pressing it folded the block — and a button does not shorten its text: with a title in that place, a long one ran over the marks on its left and the buttons on its right. The title is now text. Of the room left for words it takes up to two thirds and the workspace the rest (checked at 280, 380 and 520 px). Folding is the chevron at the start of the line, as before; pressing the name no longer folds.
- **Send once on a terminal line says where it goes.** Its tooltip was `Send a prompt to this terminal once, as soon as it is idle`; it is now `Send one prompt to this terminal only, once — apart from its schedules`.

## 0.12.8 — 2026-11-18

Send now on a terminal whose agent stopped without saying so.

- **A press no longer sits behind `Agent is working` on a resting terminal.** Orca's report that an agent is working is believed until its end is reported — and when that end never comes, until the screen has been still for 3 minutes. On one terminal the end did not come: Send now, pressed while the agent rested at an empty input box, went out four minutes later. For a run a person asks for, a working report now counts only while the screen keeps changing: 5 seconds still and the turn is taken as over — the same limit as for the screen itself.
- **Why 5 seconds tells the two apart.** An agent in a turn changes its screen the whole time. Measured on Claude Code, while it wrote an answer and while it ran a 25-second command that printed nothing, no two changes were more than 2 seconds apart — the elapsed-time lines tick. Pressed during that command, the run waited as `Agent is working` and went out 7 s after the turn ended. An agent that ended its turn with a shell still running in the background is at its prompt, and gets the run.
- **Quick looks cover every wait that passes by itself, for two minutes.** A run asked for by hand is looked at again every 3 seconds while it waits on a working agent or on another schedule's run as well, not only on a moving screen — for the first two minutes after the press, then at the usual 30-second pace, since each look reads the terminal list through the CLI (0.2 s of CPU). The extra look that an agent's status event brought in 0.12.6 is gone; the quick looks do its work.
- A scheduled run is as before: a minute of still screen, and 3 minutes for a working report whose end did not come.

## 0.12.7 — 2026-11-18

One button fewer on every terminal line.

- **Favorites are gone.** The ☆ at the head of a terminal line did one thing: a starred terminal went first on both tabs. On the Schedules tab that orders the blocks, and with schedules on one or two terminals there is nothing to order; where a terminal is hard to find among many — the picker in the form — it never applied; and the search box finds a terminal on either tab. It cost a button on every line.
- Terminals stand by workspace and title, as they did without a star. A list of favorites stored by an earlier version is left alone and no longer read.
- The welcome pages no longer mention ☆.

## 0.12.6 — 2026-11-18

Send now means seconds on a resting terminal.

- **A run a person asks for waits for 5 still seconds, not a minute.** Send now (▷) and Send once skip the schedule's time, but they went through the same idle check as a scheduled run, and "nothing new on screen for a minute" held them on an agent that was only resting: pressed right after an agent's turn, or on a terminal opened a moment ago, the prompt went out a minute or two later with `Waiting to send` on the card the whole time. For these two the screen now has to be still for 5 seconds.
- **While only that holds the run it is looked at again every 3 seconds**, not at the next 30-second check — and at once when an agent reports a stop.
- **The other checks are the same.** Nothing is typed into a working agent, onto text left in the input box, or into a dialog. A scheduled run still waits the full minute: nobody is looking at the terminal then, and a minute costs nothing.
- The reason on a waiting card reads `Screen changed a moment ago`, whichever limit applies.

Measured on a test terminal with Claude Code, before and after:

| Pressed | 0.12.5 | 0.12.6 |
|---|---|---|
| on a terminal quiet for a while | 1.7 s | 1.6 s |
| on a resting agent opened a moment ago | 151 s | 5.5 s |
| while the agent was writing an answer | 92 s | 6.9 s after it stopped |
| the same, the plugin restarted during the turn (no word from Orca that the agent works) | — | 7.0 s after it stopped |

In the last row only the still screen stands between the press and a working agent. A working Claude Code prints the whole time, so the run waited (`Screen changed a moment ago`) until the turn was over; an agent that shows nothing new for 5 seconds while it works would get the prompt behind its turn.

## 0.12.5 — 2026-11-18

Nothing above the list that the list already says.

- **The two lines above the schedules are gone.** `Next today 12:03 · <name>` with its countdown repeated what every card says under its name and what Orca's status bar shows whether the panel is open or not; `4 of 4 on` repeated the switches; `2 runs today` was a number nobody could act on. The list starts 48 px higher when every schedule is at rest — right under the search box, as on the Terminals tab — and 40 px higher while something is going on.
- **The badges stay, and only they.** `waiting`, `running` and `need attention` are counted above the list when there is one to count, so a folded block still says that a schedule in it needs a person.
- No longer in the panel: one line naming the next run among many — cards stand in the order they were made, so with many schedules that is the status bar's to say — and how many runs went out today.

Drawn on the real panel at 280 and 380 px before it was built, beside a version that kept the next-run line. The pictures in the README are still those of 0.12.1.

## 0.12.4 — 2026-11-18

A folded card says one thing about its runs at a time.

- **While a run waits to be sent, the card says that in place of the last run.** A schedule whose last run failed, with the next one waiting its turn, stacked four lines under its name: the next time, `Failed … · took 33 min`, why, and `Waiting to send` with its reason — 118 px at 380 px wide, where other cards are 86. A run that is going already took the last run's line; one that waits does now too, and that card is 86 px. The run before it, and why it failed, open with the card; when the wait ends the line is the spinner, then the new result.
- The same when the wait needs a person: the orange warning, without the last run above it.
- A card with no run waiting is as in 0.12.3 — a failed run keeps its line of why.

Drawn on the real panel at 280 and 380 px before it was built, beside a version that also moved the reason onto the result's own line: every card two lines under its name, but at 280 px eight characters of the reason were left. The pictures in the README are still those of 0.12.1.

## 0.12.3 — 2026-11-17

A folded card says why a run did not go well.

- **One line of what the agent wrote, under the last run.** A card whose last run failed, timed out, was stopped or ended at a question said `Failed today 20:05 · took 33 min` and no more; the reason was one press away. The folded card has it now, starting at the name's edge. A card whose last run went well or was skipped is as before, and so is one the agent wrote nothing about.
- **Cut where it runs out.** The line does not wrap, so such a card is 16 px higher (102 px; 86 without) whatever the agent wrote — a result line can carry 300 characters. The whole of it opens with the card, as before.
- The count on top is as before: `need attention` is for what stops a send, not for how a run ended.

Drawn on the real panel at 280 and 457 px before it was built, with the wrapped line beside it. The pictures in the README are still those of 0.12.1.

## 0.12.2 — 2026-11-17

Room between the cards and inside them.

- **Cards stand apart.** They were 4 px from each other and read as one block; now 8 px, and still 4 px from the terminal line they belong to.
- **Room inside a card.** 12 px around its content instead of 8, and 12 px between the round mark and the text — the mark and the first letters sat close to the line around the card. A folded card is 86 px (78 in 0.12.1), one that has not run yet 70 px (62). At 280 px the name has 12 px less, so a long one wraps.
- **Why a run waits, and that its terminal is closed, start at the same edge as the name.** `Waiting to send` with its reason and the closed-terminal line with **Pick a terminal** were the last lines that began under the mark. `Waiting to send` is a word now, not a grey badge — in a dark theme that badge has the card's own colour, so only its padding showed. The orange warning stays a block of its own, the card's whole width.
- The heights given for 0.12.1 below were 4 px short — measured again from line to line: 78 and 62 px, after 94 in 0.12.0.

Checked on the real panel at 280 and 457 px — the waiting line by its tests only, as it shows just while a run waits. The pictures in the README are still those of 0.12.1.

## 0.12.1 — 2026-11-17

The card from 0.12.0, tidied — on the real panel it looked off in three places.

- **Every line of a card starts at the same edge.** The name and the next run began beside the round mark while the last result began under it, at the card's left, so the mark looked like it floated on its own. The last result is now the third line of the same column.
- **A schedule that has not run yet is two lines.** Its card kept a line that held nothing but the two buttons. Send now (▷) and open (⌄) sit beside the next run again, as they did before 0.12.0.
- **A grey mark is a circle again.** A neutral fill is the card's own colour, so "not run yet", "waiting to send" and "off" showed a glyph with no circle around it. They have a line around them now, and off is an empty circle — the `Off` under the name says the rest.
- Cards are lower: 78 px folded (94 in 0.12.0) and 62 px for a schedule that has not run yet (94) — lower than in 0.11.2 too (91 and 65). At 280 px the next run wraps to a second line beside the buttons, and a name that broke in two fits on one. Checked on the real panel at 280 and 457 px, and in both themes with the scenarios.

## 0.12.0 — 2026-11-17

The schedule card, redrawn, and five ways a check could go wrong, closed.

- **A card is a filled surface with a line around it and a round mark at its left.** The mark is for a glance down the list: what is going on now — running ▸, a person must act !, waiting to send … — else how the last run went — ✓ ✕ – ? — and ○ when the schedule is off. The name and its switch sit beside it with the next run under them. Folded, the last result is a word in the mark's colour (`Succeeded today 16:51 · took 3 min`) instead of a badge that said the same thing twice; opened, the badge is back with what the agent wrote. All colours come from Orca's theme, and the line stays because a light theme gives the card surface the panel's own colour — without it nothing showed where a card ends. Checked on the real panel at 280 and 457 px in the dark theme, and in both themes with the scenarios.
- **A send that throws is not sent again.** When the CLI call itself failed in a way nobody saw the end of, the run stayed "waiting to send" and the next check typed the prompt a second time. It is now recorded as Failed, once.
- **One schedule that throws no longer ends the check.** The schedules after it were skipped without a word in the log. It is logged (`<name>: check failed — …`) and tried again; the others go out. A terminal list in a shape this version does not know, or one that throws, is a wait like a missing CLI.
- **An edit storage refuses is undone.** The form said it could not save while the worker kept the schedule in memory, and never wrote it — so it came back later, and a second press of Create added a second copy. Now the edit is rolled back, and a write that fails after a send is tried again with the next check.
- **A schedule whose run is going keeps its terminal.** Its end is read off the terminal it was sent to; moved meanwhile, the run was closed by whatever the other terminal's agent was doing. The form says `Its run is still going — change the terminal once it has ended`; everything else can be edited. A schedule moved while it waits types its `/clear` into the new terminal.
- **Checks do not pile up behind a hung CLI call.** One runs and at most one waits; before, the 30-second timer stacked them and every panel edit waited behind them all.
- A save from something other than the panel with a missing or mistyped field is refused with the form's wording instead of a TypeError. Stored schedules that cannot be read are counted in the log when the worker starts.

## 0.11.2 — 2026-11-17

- **The counts on top are a line of words**: `4 of 4 on · 2 runs today`. They were pills (`4 schedules`, `4 on`, `2 runs today`) that looked like filters and did nothing when pressed, and `4 schedules` repeated the tab's own count. Badges are left for what is out of the ordinary — waiting, running, need attention — and show only then.

## 0.11.1 — 2026-11-17

- **The favorite star shows that it is on.** It was the same outline star either way: Orca's ghost buttons ignore their tone, so the accent meant to mark a favorite never showed, and with a single terminal block there was no order to change either — a press looked like it did nothing. It is now ☆ when off and ★ when on.

## 0.11.0 — 2026-11-17

The schedule card, redone for a glance.

- **A card is folded until it is opened.** Folded, it shows the name with its switch, the next run with the time left (`next today 19:13 · in 2h 33m`), and how the last run went — status, when, how long. Two buttons instead of four: send now (▷) and open (⌄).
- **Opened in place** (⌄): what the agent wrote and its link, how the run's end was seen, the rule (with `/clear` when it clears first), the start of the prompt, then **Edit**, **Duplicate** and **Delete** as named buttons, and the history. Orca's panel kit has no menu that pops up, so the card opens instead. Folding a card drops its delete question.
- **How sending works** moved from under the list to Settings, with **What's new** beside *Show the introduction again*. The list holds schedules only.
- The title row's four buttons stay in one row on a very narrow panel — at 280 px with a scrollbar they broke in two; the title gives way instead.

Checked on the real panel at 280 and 457 px, folded and opened.

## 0.10.3 — 2026-11-17

- **A long address no longer pushes the card out of the panel.** A result link has no spaces, so on a narrow panel it ran past the card's edge and the whole panel scrolled sideways (a 304 px panel, a 41-letter address). The site is now the link, and the path follows it as text that breaks after each `/`, `.`, `-`, `?`, `&`, `=`.
- The same for anything a person or an agent wrote — a schedule's name, a summary, the reason in a note, an imported name: a run of 16 letters without a space gets a place to break. Checked on the real panel at 280, 304 and 457 px.

## 0.10.2 — 2026-11-17

From a day of real use: two runs on a long-lived Claude Code terminal ended late and without their results.

- **A result line ends the run.** The first check that sees the run's line takes it and ends the run. Before, the line was read only once the run had ended some other way — on that terminal no end event came, so the run waited for a quiet screen while its line sat there, and on a small pane later output can push the line off first.
- **A result line that comes after the end is still taken**, for 60 minutes. An agent that ends its turn to wait for its own background command writes the line when the command is done; by then the run was recorded as `Done · No result line on screen`. The record now takes the line's status, summary and link, and a late Failed is notified.
- **Quiet means nothing new on screen.** An idle Claude Code repaints its status line every few seconds to minutes: the terminal's last-output time kept moving while the text stayed the same (measured: 7 moves in 4 minutes, no change in the text). "Quiet for a minute" before sending and "quiet for 3 minutes" for an end by screen were met only by chance — one run stayed Running for 17 minutes after its agent had stopped, and another waited to send behind `the screen moved within a minute`. Text unchanged since an earlier check now counts as quiet.
- A link that Claude Code draws with its mark (`⧉ https://…`) is read; it was dropped.
- The log says how each run ended: `(agent done)`, `(result line)` or `(by screen)`.
- Korean: a note with its reason reads `화면 기준 · 화면에 결과 줄이 없음` — the two parts ran together.

## 0.10.1 — 2026-11-17

- **Send now is one run at a time.** The ▷ on a schedule is off while that schedule waits to send or its run is going, and when its terminal is closed; the tooltip says which. Pressed twice, it used to queue a second send behind the first.
- A schedule waiting to send shows a grey **Waiting to send** badge from the press on. Before, the card showed nothing until the first check gave a reason.
- A warning comes with the way out: **Pick a terminal** when the terminal is gone, **Show this terminal in Orca** when a dialog, unsent text or a missing agent is in the way.
- A schedule that is on while its terminal is closed says so in orange (it was grey), with **Pick a terminal**.
- Deleting a schedule asks first, in the card, and says how many past results go with it. Undo stays.
- `orca plugin check` draws one more scene, `stuck`.

## 0.10.0 — 2026-11-17

- **Ask for a one-line result.** A schedule can ask the agent to end its reply with `[result <tag> ok|failed|skipped] summary [link] URL [end]`. When the run ends the worker reads that line off the terminal screen, and the record shows Succeeded, Failed or Skipped with the summary and the link. The agent only prints text, so nothing new needs permission. On by default for a new schedule, off for Send once and for schedules saved before; a prompt that starts with `/` never gets the sentence. README "Result".
- A failure notification carries the summary the agent gave.
- **What's new** under *How sending works* opens the release notes — what each version changed.
- `orca plugin check` draws one more scene, `result`.
- Settings can copy schedules over from the OrcaCron menubar app, switched off, on a computer that has that app's schedules. README "Import from OrcaCron".

Fixed

- A prompt that starts with `--` was read by the Orca CLI as a flag and never sent (`Unknown flag`, or the CLI's help for `--help`). The text now goes as `--text=<prompt>`.
- A second schedule could send into a terminal while another schedule's run there was still going, and both were then closed by the same reply. It now waits for that run to end.
- A date more than 400 days ahead — a picked date in a later year, or 29 February — was saved as "never runs again". The search now runs to the rule's last year, or eight years.
- One stored schedule that could not be read (a number where the times go, an empty history entry) stopped every schedule, or the worker itself. Storage is now read field by field.
- A one-off send did not show its result — the note, how long it took, the summary and link were recorded but not drawn.
- A run that stopped at a question was green like a finished one; it is orange now.
- Searching did not open a folded block, so a found schedule stayed out of sight.
- History counted 30 records and showed 10; it shows all it counts.

Changed

- A run asked for a result that ends without the line says `No result line on screen` in its record.
- The 6-hour status reads **Timed out** (was "No result", which now means something else).
- The form says which clock the times are on (`Asia/Seoul, UTC+9`), and takes `9:30 pm` as well as `21:30`.
- Result links with a name before the site (`user@site`) are dropped, and a link shows its site in full.
- Korean: 휴일 → 주말 for Saturday and Sunday.

## 0.9.13 — 2026-11-17

- A result line wraps instead of being cut to one line. At 360px a late run's record lost how long it took (`… sent 3 h 12 min late · took 4 …`); past results under a schedule wrap the same way.

## 0.9.12 — 2026-11-17

- The plugin page gets two screenshots: a late catch-up on the Schedules tab, and the panel in Korean. No change in behaviour.
- `orca plugin check` draws the scene `late`, and `korean` now shows the usual day rather than the no-CLI warnings.

## 0.9.11 — 2026-11-17

- The plugin page gets an icon and a cover picture. No change in behaviour.

## 0.9.10 — 2026-11-17

- README shows the panel: the Schedules tab and the introduction. No change in behaviour.
- `orca plugin check` draws one more scene, `open` — every terminal open, one run going, one waiting.

## 0.9.9 — 2026-11-17

- A run that went out after its time had passed unchecked (the computer asleep, Orca closed) says so: its record reads `sent 6 h 2 min late`, and a notification goes out when it is sent. Sending itself is unchanged — such a run was already caught up once.

## 0.9.8 — 2026-11-17

- When the worker finds no Orca CLI (Windows and Linux for now), the Terminals tab and the form's terminal picker say `Orca CLI not found` instead of asking you to run an agent that could never show up.
- README and the catalog description say the plugin is macOS only for now.

## 0.9.7 — 2026-11-17

First public release (`gook-lab.agent-scheduler`).

- One-off sends still waiting are counted apart from those sent: `Waiting to send 1 · Sent 2`. A send stuck on a closed terminal no longer reads as sent.
- While the lists are being read the tabs carry no number, rather than a 0 that reads as none.

## 0.9.0 – 0.9.6 — 2026-11-13

- A terminal whose agent mark blinks out for a second or two stays in the list and the form (kept for two checks).
- Entering the Terminals tab reads the list afresh. A search that hides everything offers Clear search. A saved schedule is tinted for a few seconds.
- A new one-off send opens its terminal's sent group. With no agent terminal open, the panel says how to get one, with a reload.
- `/clear` first (Start a new conversation) is for schedules only, not one-off sends.
- The next run counts down every second, a run being sent spins, and both tabs show a placeholder until the first answer.
- Settings and the form share the title row (title and ×) with a line under it. Form spacing by group.

## 0.4.0 – 0.8.0 — 2026-11-13

- Sends to a terminal you pick instead of launching a new agent; English by default, Korean when Orca is in Korean.
- Laid out like Orca's own sidebars: title row with icon buttons, tabs, search.
- Form flow: the chosen terminal on one line, why Create is off, back to the result after saving; orange only when a person must act.
- Favorites, agent marks, a three-page introduction on first open, and how sending works under the list.
