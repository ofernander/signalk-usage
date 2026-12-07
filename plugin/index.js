const schema = require('./lib/schema');
const InfluxClient = require('./lib/influxClient');
const UsageCoordinator = require('./lib/usageCoordinator');
const Publisher = require('./lib/publisher');
const routes = require('./lib/routes');
const { getAbsoluteRange } = require('./lib/timeUtils');
const thoth = require('./lib/thoth-client.cjs');
const pkg = require('../package.json');

const DIRECTIONALITIES = ['producer', 'consumer', 'bidirectional', 'auto'];

function bucketCount(n) {
  if (n === 0) return '0';
  if (n <= 2) return '1-2';
  if (n <= 5) return '3-5';
  if (n <= 10) return '6-10';
  return '11+';
}

module.exports = function (app) {
  let plugin = {
    id: 'signalk-usage',
    name: 'SignalK-Usage',
    description: 'Report Electrical and Tank Usage',
    schema: schema,

    influxClient: null,
    usageCoordinator: null,
    publisher: null,
    updateTimer: null,
    telemetry: null
  };

  // Anonymous usage statistics, see README "Usage statistics / Telemetry".
  // Read at every ping so it reflects current state; never includes paths,
  // names or InfluxDB connection details.
  function telemetryFields(options) {
    const power = (options.power || []).filter(item => item.enabled !== false);
    const tankage = (options.tankage || []).filter(item => item.enabled !== false);
    const reporting = options.reporting || {};
    const coordinator = plugin.usageCoordinator;

    const fields = {
      influxConnected: !!coordinator,
      powerItems: bucketCount(power.length),
      tankItems: bucketCount(tankage.length),
      largeTankUsed: tankage.some(item => item.largeTank === true),
      namedRangesUsed: [...power, ...tankage].some(item =>
        (item.periods || []).some(period => period && getAbsoluteRange(period.range) !== null)
      ),
      unitPreference: reporting.unitPreference,
      updateInterval: reporting.updateInterval,
      cacheResults: reporting.cacheResults
    };

    if (coordinator) {
      fields.dataReady = coordinator.isReady;
    }

    const directionalities = [...new Set(
      power.map(item => item.directionality).filter(d => DIRECTIONALITIES.includes(d))
    )].sort();
    if (directionalities.length > 0) {
      fields.directionalities = directionalities.join(',');
    }

    return fields;
  }

  function startTelemetry(options) {
    stopTelemetry();
    try {
      plugin.telemetry = thoth.start({
        app: 'signalk-usage',
        version: pkg.version,
        dataDir: app.getDataDirPath(),
        enabled: options.telemetry !== false,
        core: { skVersion: app.config && app.config.version },
        custom: () => telemetryFields(options),
        debug: app.debug
      });
    } catch (err) {
      app.debug(`Telemetry not started: ${err.message}`);
    }
  }

  function stopTelemetry() {
    if (plugin.telemetry) {
      plugin.telemetry.stop();
      plugin.telemetry = null;
    }
  }

  plugin.start = function (options, restartPlugin) {
    // Before any early return so unconfigured installs are still counted
    startTelemetry(options);

    try {
      app.debug('Starting SignalK-Usage plugin');
      
      // Validate configuration
      if (!options.influx) {
        app.setPluginError('InfluxDB configuration is required');
        return;
      }

      app.setPluginStatus('Connecting to InfluxDB...');

      // Initialize InfluxDB client (read-only)
      plugin.influxClient = new InfluxClient(
        options.influx,
        app
      );

      // Test connection
      plugin.influxClient.ping()
        .then(() => {
          app.debug('InfluxDB connected successfully');
          
          // Initialize usage coordinator
          plugin.usageCoordinator = new UsageCoordinator(
            app,
            plugin.influxClient,
            options
          );
          
          // Start periodic updates
          const updateInterval = (options.reporting?.updateInterval || 60) * 1000;
          
          // Initial calculation
          plugin.usageCoordinator.calculateAll()
            .then(() => {
              app.debug('Initial usage calculation complete');
              
              // Initialize publisher
              plugin.publisher = new Publisher(
                app,
                plugin.usageCoordinator,
                options
              );
              
              plugin.publisher.start();
              
              app.setPluginStatus('Running');
            })
            .catch(err => {
              app.setPluginError(`Initial calculation failed: ${err.message}`);
            });
          
          // Set up periodic recalculation
          plugin.updateTimer = setInterval(() => {
            plugin.usageCoordinator.calculateAll()
              .catch(err => {
                app.debug(`Periodic calculation error: ${err.message}`);
              });
          }, updateInterval);
          
        })
        .catch(err => {
          app.setPluginError(`InfluxDB connection failed: ${err.message}`);
        });

    } catch (err) {
      app.setPluginError(`Failed to start: ${err.message}`);
    }
  };

  plugin.stop = function () {
    try {
      app.debug('Stopping SignalK-Usage plugin');

      stopTelemetry();

      if (plugin.updateTimer) {
        clearInterval(plugin.updateTimer);
        plugin.updateTimer = null;
      }
      
      if (plugin.publisher) {
        plugin.publisher.stop();
      }
      
      if (plugin.usageCoordinator) {
        plugin.usageCoordinator.stop();
      }
      
      if (plugin.influxClient) {
        plugin.influxClient.close();
      }
      
      app.setPluginStatus('Stopped');
    } catch (err) {
      app.setPluginError(`Error stopping plugin: ${err.message}`);
    }
  };

  // Register routes
  plugin.registerWithRouter = function (router) {
    routes(router, app, plugin);
  };

  return plugin;
};