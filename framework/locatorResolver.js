exports.getLocator = (page, locatorConfig) => {
  switch (locatorConfig?.type) {
    case "textbox":
      return page.getByRole("textbox", { name: locatorConfig.name });

    case "button":
      return page.getByRole("button", { name: locatorConfig.name });

    case "dropdown":
      return page.locator(locatorConfig.selector);

    case "locator":
      return page.locator(locatorConfig.selector);

    case "text":
      return page.getByText(locatorConfig.value);

    default:
      throw new Error("❌ Unknown locator type: " + locatorConfig?.type);
  }
};
