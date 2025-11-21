const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { executeStep } = require("../automation/framework/stepExecutor");

// Test data loader with validation
const loadTestData = (dataFile) => {
  if (!dataFile) return {};
  const dataPath = path.resolve("automation", dataFile);
  if (!fs.existsSync(dataPath)) {
    throw new Error(`Test data file not found: ${dataPath}`);
  }
  return JSON.parse(fs.readFileSync(dataPath, "utf8"));
};

// Load main configuration once
const loadMainConfig = () => {
  const configPath = path.resolve("automation", "Peoplease.json");
  return JSON.parse(fs.readFileSync(configPath, "utf8"));
};

const mainConfig = loadMainConfig();
const activeEnv = process.env.ENV || mainConfig.environment;
const env = mainConfig.environments[activeEnv];

console.log(`\n Environment: ${activeEnv}`);
console.log(`Base URL: ${env.baseURL}`);

// Single test: page-wise sequential flow
test('End-to-End Page Flow Test', async ({ page }) => {
  
  // --- LOGIN STEP (once) ---
  console.log("\nRunning Login Step");
  const loginTestDef = mainConfig.tests.find(t => t.page === "loginPage");
  if (!loginTestDef) throw new Error("Login test definition not found in config");

  const loginData = loadTestData(loginTestDef.dataFile);
  const loginCtx = { env, data: loginData, page: mainConfig.pages[loginTestDef.page], testName: loginTestDef.name };
  
  await executeTestCase(page, loginTestDef, loginCtx);

  // --- LOOP THROUGH REMAINING PAGES ---
  const pageTests = mainConfig.tests.filter(t => t.page !== "loginPage");

  for (const testDef of pageTests) {
    console.log(`\nRunning Page Test: ${testDef.name}`);
    const pageConfig = mainConfig.pages[testDef.page];
    if (!pageConfig) {
      throw new Error(`Page configuration not found: ${testDef.page}`);
    }

    const testData = loadTestData(testDef.dataFile);
    const ctx = {
      env,
      data: testData,
      page: pageConfig,
      testName: testDef.name
    };

    await executeTestCase(page, testDef, ctx);
  }
});

// --- HELPER FUNCTION ---
const executeTestCase = async (page, testDef, ctx) => {
  console.log(`\nRunning Test Case: ${testDef.name}`);
  
  for (const [index, step] of testDef.steps.entries()) {
    try {
      console.log(`   Step ${index + 1}: ${step.action} ${step.locator || ''}`);
      await executeStep(page, step, ctx);
    } catch (error) {
      console.error(`Test "${testDef.name}" failed at step ${index + 1}:`, step);
      console.error('Error:', error.message);
      
      // Take screenshot on failure
      await page.screenshot({ 
        path: `test-results/screenshot-${testDef.name}-${index}.png`,
        fullPage: true 
      });
      throw error;
    }
  }

  console.log(`Test "${testDef.name}" completed successfully`);
};
