// npm run schedule:switch -- [--date YYYY-MM-DD]
//
// Makes public/feed/schedule.json the timetable whose go-live date (in
// public/feed/go-live.json) is the latest one that has arrived, with the
// special-date corrections in scripts/schedule/date-overrides.json. Run daily
// by the "Switch schedule" workflow, which commits and deploys when this
// changes the file.

import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { withDateOverrides } from './schedule/build.ts'
import { formatSchedule } from './schedule/check.ts'
import { CURRENT, liveOn, pacificToday, readDateOverrides, readGoLive, timetablePath } from './schedule/files.ts'

const args = process.argv.slice(2)
const i = args.indexOf('--date')
const today = i === -1 ? pacificToday() : args[i + 1]

const dates = readGoLive()
const live = liveOn(today, dates)
if (live === null) {
  console.log(`No timetable has gone live by ${today}.`)
  output('false')
  process.exit(0)
}

const source = timetablePath(live)
const schedule = JSON.parse(readFileSync(source, 'utf8'))
schedule.specialDates = withDateOverrides(schedule.specialDates, readDateOverrides())
const text = formatSchedule(schedule)
const same = existsSync(CURRENT) && readFileSync(CURRENT, 'utf8') === text
if (same) {
  console.log(`${CURRENT} is already ${source} (live since ${dates[live]}).`)
  output('false')
} else {
  writeFileSync(CURRENT, text)
  console.log(`${CURRENT} is now ${source} (live since ${dates[live]}).`)
  output('true', dates[live])
}

function output (changed: string, goLive = '') {
  if (!process.env.GITHUB_OUTPUT) return
  appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\ngo_live=${goLive}\n`)
}
