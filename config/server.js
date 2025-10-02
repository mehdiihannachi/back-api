const cronTasks = require('./function/cron');
module.exports = ({ env }) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  app: {
    keys: env.array('APP_KEYS')
  },
  cron: {
    enabled: process.env.CRON_ACTIVATED === 'ACTIVATED',
    tasks: cronTasks
  }
});
