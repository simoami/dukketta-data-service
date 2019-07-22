module.exports = {
  apps: [
    {
      name: 'app',
      script: './build/index.js',
      instance_var: 'INSTANCE_ID',
      instances: 'max',
      exec_mode: 'cluster'
    }
  ]
}
