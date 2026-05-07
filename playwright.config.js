module.exports = {
  testDir: 'e2e',
  timeout: 60000,
  use: {
    headless: true,
  },
  webServer: {
    command: 'npm start',
    port: 3000,
    reuseExistingServer: true
  }
};
