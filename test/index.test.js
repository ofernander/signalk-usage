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

test('start() deletes the old thoth-install-id file and tolerates it missing', () => {
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'signalk-usage-test-'));
  const idFile = path.join(dataDir, 'thoth-install-id');
  fs.writeFileSync(idFile, 'old-id');

  const plugin = createPlugin({
    debug: () => {},
    error: () => {},
    setPluginError: () => {},
    setPluginStatus: () => {},
    getDataDirPath: () => dataDir,
    selfId: 'test-vessel'
  });

  // No `influx` option: start() takes its early return, so no network is used
  plugin.start({});
  assert.equal(fs.existsSync(idFile), false);
  assert.doesNotThrow(() => plugin.start({}));

  fs.rmSync(dataDir, { recursive: true, force: true });
});
