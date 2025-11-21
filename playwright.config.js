// playwright.config.js
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  timeout: 60000, // Test-level timeout (400 seconds)
  expect: {
    timeout: 60000 // Assertion timeout
  },
   /* Reporter to use */
  reporter: 'html',
  
  use: {
    actionTimeout: 60000,      // click, fill, press, etc
    navigationTimeout: 60000,  // page.goto, page.waitForURL
    headless: false             // optional: show browser
  }

 
});
