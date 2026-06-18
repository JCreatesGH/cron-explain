# Changelog

All notable changes are documented here, following
[Keep a Changelog](https://keepachangelog.com/) and [SemVer](https://semver.org/).

## [0.2.0]

### Added
- **6-field (seconds-first) cron** support — the form used by Quartz, Spring
  `@Scheduled`, Jenkins, and many k8s tools. 5-field expressions are unchanged.
- Quartz `?` ("no specific value") in the day-of-month / day-of-week field.

### Changed
- `nextRuns`/`prevRuns` are second-accurate for sub-minute schedules; `humanize`
  describes them ("every 15 seconds", "at 09:00:30"). The seconds field is
  ignored when it is just `0`, so all 5-field output is byte-for-byte the same.

## [0.1.0]

### Added
- `humanize`, `nextRuns`, `prevRuns`, `isValidCron`, `parseCron`, and a
  `cron-explain` CLI, with the correct Vixie-cron day-of-month/day-of-week rule.
