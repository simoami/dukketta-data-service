module.exports = {
  apps: [
    {
      name: 'app',
      script: './build/index.js',
      instance_var: 'INSTANCE_ID',
      port: 3000,
      instances: 'max',
      exec_mode: 'cluster'
    }
  ]
}
