export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { getEnv } = await import("@/server/env");
      getEnv();
    } catch (error) {
      // Fail fast at startup, but print only the safe message: no stack trace or file paths.
      const message = error instanceof Error ? error.message : String(error);
      console.error(message);
      process.exit(1);
    }
  }
}
