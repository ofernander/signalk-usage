const schema = require('./lib/schema');
const InfluxClient = require('./lib/influxClient');
const UsageCoordinator = require('./lib/usageCoordinator');
const Publisher = require('./lib/publisher');
const routes = require('./lib/routes');
const fs = require('fs');
const path = require('path');

module.exports = function (app) {
  let plugin = {
    id: 'signalk-usage',
    name: 'SignalK-Usage',
    description: 'Report Electrical and Tank Usage',
    schema: schema,
    
    influxClient: null,
    usageCoordinator: null,
    publisher: null,
    updateTimer: null
  };

  plugin.start = function (options, restartPlugin) {
    // Delete the install ID left behind by the removed Thoth telemetry; never blocks startup.
    try {
      fs.rmSync(path.join(app.getDataDirPath(), 'thoth-install-id'), { force: true });
    } catch {}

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