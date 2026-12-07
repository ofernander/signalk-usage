const test = require('node:test');
const assert = require('node:assert/strict');
const createPlugin = require('../plugin/index.js');

test('plugin constructor returns a valid Signal K plugin object', () => {
  const mockApp = {
    debug: () => {},
    error: () => {},
    setPluginError: () => {},
    setPluginStatus: () => {},
    selfId: 'test-vessel'
  };

  const plugin = createPlugin(mockApp);

  assert.equal(typeof plugin, 'object');
  assert.equal(plugin.id, 'signalk-usage');
  assert.equal(typeof plugin.name, 'string');
  assert.equal(typeof plugin.schema, 'object');
  assert.equal(typeof plugin.start, 'function');
  assert.equal(typeof plugin.stop, 'function');
  assert.equal(typeof plugin.registerWithRouter, 'function');
});

// Telemetry: the real client is never run. Replacing `start` on the module
// object works because Node's module cache hands the plugin the same object.
const thoth = require('../plugin/lib/thoth-client.cjs');
const pkg = require('../package.json');

function setupTelemetryFake() {
  const calls = [];
  const handles = [];
  thoth.start = (options) => {
    const handle = { stopped: 0, stop() { this.stopped++; } };
    calls.push(options);
    handles.push(handle);
    return handle;
  };
  const mockApp = {
    debug: () => {},
    error: () => {},
    setPluginError: () => {},
    setPluginStatus: () => {},
    getDataDirPath: () => '/tmp/signalk-usage-test-data',
    config: { version: '2.38.0' },
    selfId: 'test-vessel'
  };
  // No `influx` option: start() takes its early return, so no network is used
  return { calls, handles, plugin: createPlugin(mockApp) };
}

test('telemetry starts with the shipped options and no test overrides', () => {
  const { calls, plugin } = setupTelemetryFake();
  plugin.start({});

  assert.equal(calls.length, 1);
  const options = calls[0];
  assert.equal(options.app, 'signalk-usage');
  assert.equal(options.version, pkg.version);
  assert.equal(options.dataDir, '/tmp/signalk-usage-test-data');
  assert.equal(options.enabled, true);
  assert.deepEqual(options.core, { skVersion: '2.38.0' });
  assert.equal(typeof options.custom, 'function');
  assert.equal('endpoint' in options, false);
  assert.equal('initialDelayMs' in options, false);
});

test('telemetry option false disables telemetry', () => {
  const { calls, plugin } = setupTelemetryFake();
  plugin.start({ telemetry: false });
  assert.equal(calls[0].enabled, false);
});

test('stop() and a repeated start() stop the previous telemetry handle', () => {
  const { handles, plugin } = setupTelemetryFake();
  plugin.start({});
  plugin.start({});
  assert.equal(handles[0].stopped, 1);
  plugin.stop();
  assert.equal(handles[1].stopped, 1);
});

test('telemetry custom fields summarise config without identifying data', () => {
  const { calls, plugin } = setupTelemetryFake();
  const options = {
    power: [
      { path: 'electrical.solar.1.power', directionality: 'producer', periods: [{ range: '1h' }] },
      { path: 'electrical.batteries.512.power', directionality: 'auto', periods: [{ range: 'today' }] },
      { path: 'electrical.chargers.2.power', directionality: 'producer', periods: [] },
      { path: 'electrical.x.power', directionality: 'free text', enabled: false }
    ],
    tankage: [{ path: 'tanks.freshWater.0.remaining', largeTank: true, periods: [{ range: '24h' }] }],
    reporting: { unitPreference: 'imperial', updateInterval: 300, cacheResults: true }
  };
  plugin.start(options);

  const fields = calls[0].custom();
  assert.deepEqual(fields, {
    influxConnected: false,
    powerItems: '3-5',
    tankItems: '1-2',
    largeTankUsed: true,
    namedRangesUsed: true,
    unitPreference: 'imperial',
    updateInterval: 300,
    cacheResults: true,
    directionalities: 'auto,producer'
  });
});
