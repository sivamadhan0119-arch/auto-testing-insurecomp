const { getLocator } = require("./locatorResolver");
const { resolveValue } = require("./variableResolver");

exports.executeStep = async (page, step, ctx) => {
  // Handle loop action
  if (step.action === "loop") {
    const array = resolveValue(step.array, ctx);
    const indexVar = step.index;
    
    console.log(`Starting loop with ${array.length} iterations`);
    
    for (let i = 0; i < array.length; i++) {
      console.log(`   Iteration ${i + 1}/${array.length}`);
      
      // Create context for this iteration
      const loopCtx = {
        ...ctx,
        [indexVar]: i
      };
      
      // Execute each step in the loop
      for (const loopStep of step.steps) {
        await executeLoopStep(page, loopStep, loopCtx, i);
      }
    }
    return;
  }
  
  // Handle conditional action
  if (step.action === "if") {
    const condition = resolveValue(step.condition, ctx);
    
    if (condition) {
      console.log(`Condition met, executing then block`);
      for (const thenStep of step.then.steps) {
        await exports.executeStep(page, thenStep, ctx);
      }
    } else if (step.else) {
      console.log(`Condition not met, executing else block`);
      for (const elseStep of step.else.steps) {
        await exports.executeStep(page, elseStep, ctx);
      }
    }
    return;
  }
  
  // Handle regular steps
  await executeRegularStep(page, step, ctx);
};

async function executeRegularStep(page, step, ctx) {
  switch (step.action) {
    case "navigate":
      {
        const url = resolveValue(step.value, ctx);
        await page.goto(url, { waitUntil: step.waitUntil || "load" });
        console.log("➡ Navigated to:", url);
      }
      break;

    case "type": {
      const value = resolveValue(step.value, ctx);
      const locator = getLocator(page, ctx.page.locators[step.locator]);
      await locator.fill(value);
      console.log(`Typing into ${step.locator} => ${value}`);
      break;
    }

    case "click": {
      const locator = getLocator(page, ctx.page.locators[step.locator]);

      if (step.waitForNavigation) {
        const waitUntil = step.waitUntil || "load";
        await Promise.all([
          page.waitForNavigation({ waitUntil }),
          locator.click(),
        ]);
      } else {
        await locator.click();
      }

      console.log(`Clicked ${step.locator}`);
      break;
    }

    case "dropdownSelect":
      await getLocator(page, ctx.page.locators[step.locator]).click();
      await page.waitForTimeout(1000);
      await page.getByText(resolveValue(step.value, ctx), { exact: true }).click();
      console.log(`Dropdown selected ${resolveValue(step.value, ctx)}`);
      break;

    case "dropdownSelectExact":
      try {
        await getLocator(page, ctx.page.locators[step.locator]).click();
        await page.getByText(resolveValue(step.value, ctx), { exact: true }).click();
        console.log(`Dropdown exact selected ${resolveValue(step.value, ctx)}`);
      } catch(e) {
        console.log(e);
      }
      break;

    case "press":
      await page.keyboard.press(step.key);
      console.log(`Pressed key: ${step.key}`);
      break;

    case "wait":
      await page.waitForTimeout(step.value);
      console.log(`Waited: ${step.value}ms`);
      break;

    default:
      throw new Error(`Unknown action: ${step.action}`);
  }
}

async function executeLoopStep(page, step, ctx, index) {
  // Replace {{i}} in values and locators
  const processedStep = { ...step };
  
  if (processedStep.value && typeof processedStep.value === 'string') {
    processedStep.value = processedStep.value.replace('{{i}}', index);
  }
  
  if (processedStep.locator && typeof processedStep.locator === 'string') {
    processedStep.locator = processedStep.locator.replace('{{i}}', index);
  }
  
  if (processedStep.nth !== undefined) {
    processedStep.nth = index;
  }
  
  await executeRegularStep(page, processedStep, ctx);
}
