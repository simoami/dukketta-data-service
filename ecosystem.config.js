module.exports = {
  apps: [{
    name: 'app',
    script: 'yarn babel:node -- server',
    port: 3000,
    instances: 'max',
    exec_mode: 'cluster'
  }]
};
