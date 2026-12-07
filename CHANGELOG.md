# Changelog

## [0.3.0]

### Added
- Anonymous usage statistics: a daily ping with the plugin version, Signal K server version, Node.js major version, OS, CPU architecture and a summary of settings (item counts as ranges, directionality types in use, unit preference, update interval, cache setting). No paths, names or InfluxDB details are sent. On by default; turn off with the new **Send anonymous usage statistics** plugin option. See "Usage statistics / Telemetry" in the README.
- Screenshots for the Signal K App Store listing and the README.

## [0.2.9] - 2026-06-23

### Changed
- npm package also excludes `.git/` and `*.log` files.

## [0.2.8] - 2026-06-23

### Changed
- Added `.npmignore` so tests, CI configuration and development notes are no longer published to npm.

## [0.2.7] - 2026-06-23

### Fixed
- Plugin failed to load on a clean install because `@influxdata/influxdb-client-apis` was missing from the dependencies.
- Plugin no longer refuses to start when no tank or power items are configured. Status shows "Connecting to InfluxDB..." during startup.

### Added
- Plugin unit test (`npm test`) and the Signal K plugin CI workflow.

### Changed
- License changed from MIT to GPL-3.0.

## [0.2.6] - 2026-03-31

### Fixed
- Power totals were rejected as "Insufficient coverage" when a period had missing days or hours. Totals are now calculated from whatever data exists in the period.

## [0.2.5] - 2026-03-26

### Fixed
- Published usage values are always numeric, preventing string-typed fields in InfluxDB when usage paths are recorded back into it.

## [0.2.4] - 2026-03-19

### Added
- Calendar periods: `today`, `yesterday`, `this_week`, `last_week`, `this_month`, `last_month`, `last_6_months`, `this_year`, `last_year`.

## [0.2.3] - 2026-03-18

### Fixed
- Dashboard charts no longer show bars for a direction (generated, consumed, added) whose period total is zero, which suppresses sensor noise.

## [0.2.2] - 2026-03-18

### Fixed
- Web app icon was missing from the npm package.

## [0.2.1] - 2026-03-18

Includes 0.2.0, which was not published to npm.

### Changed
- Dashboard redesign: Electrical and Tankage sections side by side at full width; each item is a card with clickable periods and a bar chart for the selected period. Stacks vertically on mobile.
- Footer with a link to the GitHub repository.

### Fixed
- Chart axis for power showed `Wh` instead of `W`.

## [0.1.8] - 2026-03-15

### Fixed
- InfluxDB queries failed with "unsupported input type for mean aggregate: string" when a value field was stored as a string. Values are now cast to float.

### Changed
- Tank calculation tuned: consumption smoothing set to 40% of the period for periods up to 24 hours and 35% for longer periods; refill minimum duration reduced to 2 minutes.
- Default tank aggregation for the 24h period is 5 minutes.

## [0.1.7] - 2026-01-29

### Fixed
- Publisher writes only numeric values. Invalid values are published as 0 instead of strings or NaN.

## [0.1.6] - 2026-01-24

### Changed
- Tank consumption and refills are calculated separately for more accurate totals: consumption from heavily smoothed levels scaled to the period length, refills from 1-hour smoothing.

## [0.1.5] - 2026-01-24

### Added
- **Large Tank (≥10 gallons)** option, which raises the refill detection threshold from 1 to 5 gallons.
- Custom query results include tank consumed and added totals.

### Changed
- Tank calculation ignores level changes less than 2 minutes apart to filter sensor noise; refills must last at least 5 minutes.
- Finer default aggregation windows for periods.
- Dashboard subtitles and header simplified.

## [0.1.4] - 2026-01-24

### Added
- Web app dashboard showing electrical and tank usage per period, updated live over the Signal K WebSocket, with a Custom Query tab for any date range.
- REST API: `/api/usage`, `/api/usage/:path`, `/api/query`, `/api/config`.

### Changed
- Tank usage calculation reworked.

## [0.1.3] - 2026-01-18

### Fixed
- Repository URL in `package.json`.

## [0.1.2] - 2026-01-18

### Fixed
- Tank consumption rate was rounded to 1 decimal place, which turned small rates into zero. Rates now use 4 decimal places.

## [0.1.1] - 2026-01-18

### Changed
- Default update interval raised from 20 to 300 seconds.
- Plugin display name changed to "SignalK-Usage".

## [0.1.0] - 2026-01-18

### Added
- Initial release. Reads Signal K data stored in InfluxDB 2.x and publishes, for configurable periods, energy consumed and generated (Wh) for electrical paths and volume consumed and added for tank paths under `usage.*`.
