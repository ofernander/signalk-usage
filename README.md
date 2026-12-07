# signalk-usage

![SignalK-Usage dashboard](./public/assets/screenshots/main.png)

![SignalK-Usage screenshot](./public/assets/screenshots/ss_1.png)

Uses infuxDB data to caculate tank and electrical usage

## Dependencies

- SignalK server with signalk-to-influxdb2 plugin
- InfluxDB 2.x 

## Installation

Install via SignalK Appstore or:
```bash
cd ~/.signalk
npm install signalk-usage
```

Configure InfluxDB connection and paths in plugin settings, then restart SignalK.

## Usage statistics / Telemetry
Out of simple curiosity this app collects and sends anonymous usage statistics which includes the following.

What is sent:
- A random ID generated on first run (not derived from your device, account or anything about you)
- The plugin version, and the Signal K server version
- Node.js major version, operating system and CPU architecture
- App specific settings:
  - Whether the plugin is connected to InfluxDB and has finished its first calculation
  - How many power and tank items are configured, as a range (for example 1-2 or 3-5), never their paths or names
  - Which power directionality types are in use, whether any tank is marked as large, and whether calendar periods (today, this week, etc.) are used
  - The volume unit preference, update interval and cache setting
- Your IP address, stored with each ping for up to 30 days solely to detect and block abuse, then erased. It is never shown in any statistics.

What is **not** sent: names, location data/position, vessel name, MMSI, Signal K paths, your InfluxDB address, organization, bucket or token, or ANY other personal data.

Data collected is never given to a 3rd party in any form.

>**To turn telemetry off: in the SignalK admin, open Plugin Config → SignalK-Usage and untick "Send anonymous usage statistics".**
