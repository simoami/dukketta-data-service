module.exports = {
  apps: [
    {
      name: 'app',
      script: './build/index.js',
      port: 3000,
      instances: 'max',
      exec_mode: 'cluster'
    }
  ]
}
