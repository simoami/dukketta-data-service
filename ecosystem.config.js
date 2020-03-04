module.exports = {
  apps: [
    {
      name: 'app',
      script: './build/server/index.js',
      instance_var: 'INSTANCE_ID',
      instances: '-1',
      minUptime: '',
      autorestart: false,
      wait_ready: true,
      exec_mode: 'cluster',
    },
  ],
}
