// Structured API request/response logging for observability

export const logger = {
  // Log API call start
  logApiCall: (method: string, route: string, action?: string) => {
    const timestamp = new Date().toISOString();
    const actionStr = action ? ` [${action}]` : "";
    console.log(`[${timestamp}] ${method} ${route}${actionStr}`);
  },

  // Log API success
  logApiSuccess: (route: string, details?: string) => {
    const timestamp = new Date().toISOString();
    const detailsStr = details ? ` - ${details}` : "";
    console.log(`[${timestamp}] ✓ ${route} completed${detailsStr}`);
  },

  // Log API error
  logApiError: (route: string, error: Error | unknown, context?: string) => {
    const timestamp = new Date().toISOString();
    const errorMsg =
      error instanceof Error ? error.message : String(error);
    const contextStr = context ? ` [${context}]` : "";
    console.error(
      `[${timestamp}] ✗ ${route} failed${contextStr}: ${errorMsg}`
    );
  },

  // Log with custom level
  log: (level: "info" | "warn" | "error", message: string, data?: any) => {
    const timestamp = new Date().toISOString();
    const console_method =
      level === "error" ? console.error : level === "warn" ? console.warn : console.log;
    if (data) {
      console_method(`[${timestamp}] [${level.toUpperCase()}] ${message}`, data);
    } else {
      console_method(`[${timestamp}] [${level.toUpperCase()}] ${message}`);
    }
  },
};
