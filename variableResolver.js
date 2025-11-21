exports.resolveValue = (value, ctx) => {
  if (typeof value !== "string") return value;

  // env.xxx or env.credentials.xxx
  if (value.startsWith("env.")) {
    const parts = value.replace("env.", "").split(".");
    let current = ctx.env;

    for (const part of parts) {
      current = current[part];
    }
    return current;
  }

  // data.xxx
  if (value.startsWith("data.")) {
    const key = value.replace("data.", "");
    return ctx.data[key];
  }

  // literal values
  return value;
};
