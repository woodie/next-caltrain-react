# Schedule data quality

Caltrain publishes six schedules (weekday, weekend and modified, each
northbound and southbound) two ways: as website schedules and PDFs, used by
people, and as GTFS, used by other apps and Google Maps. Caltrain's staff
review the website and PDFs before they're published, while GTFS is
generated and may never be read by a person, so an error in it can go
unnoticed. The website and PDFs are the reference, and we check GTFS against
them.

**MLK Day 2027 is wrong in GTFS.** It's listed as Wednesday, January 27,
2027. MLK Day is Monday, January 18, 2027.

**Presidents' Day 2027 isn't in GTFS.** The PDF lists Monday, February 15,
2027, after GTFS's last day (January 31, 2027).

**Two Diridon times differ in the PDF.** On the modified schedule, southbound
trains 104 and 108 reach San Jose Diridon at 6:52a and 8:14a in the PDF, and
at 7:03a and 8:23a in GTFS. The website's weekday schedule shows the same
trains at 7:03a and 8:23a, as GTFS does, so the PDF seems to give the time
they arrive and wait, and the website and GTFS the time they leave. The feed
keeps 7:03a and 8:23a, the website's times.

`scripts/schedule/date-overrides.json` corrects the two dates in the feed.

| Schedule | Compared against | Result |
|---|---|---|
| Weekday and weekend | Website schedules[^1], Dec 15, 2026 | GTFS matches, every train at every station |
| Modified | Presidents' Day 2026 PDF[^2] | GTFS matches |
| Modified | Modified schedule PDF, Nov 2026 to Feb 2027[^4] | GTFS matches, except two Diridon times, where GTFS agrees with the website |
| Modified dates | Holiday page[^3] and that PDF | MLK Day 2027 is wrong in GTFS; Presidents' Day 2027 is missing |

GTFS schedules as tables: weekday
[north](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/weekday_north.csv)/[south](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/weekday_south.csv),
weekend
[north](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/weekend_north.csv)/[south](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/weekend_south.csv),
modified
[north](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/holiday_north.csv)/[south](https://github.com/woodie/next-caltrain-pwa/blob/929f6939b7b620b75a2155846e44d349016598ae/data/holiday_south.csv).

[^1]: https://www.caltrain.com/?active_tab=route_explorer_tab (Route Explorer) and https://www.caltrain.com/schedules, weekday and weekend trains in one table.
[^2]: https://www.caltrain.com/media/36463/, Feb 16, 2026. Links to older PDFs stay up around the web: [2025–2026](https://www.caltrain.com/media/36013/) (Nov 28 and Dec 24, 2025; Jan 19, 2026) predates the Jan 31, 2026 service change, so Tamien, College Park and four Diridon times differ; [MLK 2025](https://www.caltrain.com/media/34616/) (Jan 20, 2025) is an older timetable.
[^3]: https://www.caltrain.com/schedules/holiday-service-schedules
[^4]: https://www.caltrain.com/media/38107/, for Nov 27 and Dec 24, 2026, and Jan 18 and Feb 15, 2027; weekend service on Nov 26 and Dec 25, 2026, and Jan 1, 2027.
