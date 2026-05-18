// Type-safe request validation utilities

export interface ValidationError {
  field: string;
  message: string;
}

export function createValidationResult(
  valid: boolean,
  errors: ValidationError[] = []
) {
  return { valid, errors };
}

// Validate email action request
export function validateEmailActionRequest(body: unknown): {
  valid: boolean;
  errors: ValidationError[];
  data?: { messageIds: string[]; action: string };
} {
  if (!body || typeof body !== "object") {
    return createValidationResult(false, [
      { field: "body", message: "Request body is required" },
    ]);
  }

  const obj = body as any;
  const errors: ValidationError[] = [];

  // Validate messageIds
  if (!Array.isArray(obj.messageIds) || obj.messageIds.length === 0) {
    errors.push({
      field: "messageIds",
      message: "messageIds must be a non-empty array",
    });
  } else if (!obj.messageIds.every((id: any) => typeof id === "string")) {
    errors.push({
      field: "messageIds",
      message: "All message IDs must be strings",
    });
  }

  // Validate action
  const validActions = ["trash", "untrash", "archive", "mark_read"];
  if (!obj.action || !validActions.includes(obj.action)) {
    errors.push({
      field: "action",
      message: `action must be one of: ${validActions.join(", ")}`,
    });
  }

  if (errors.length > 0) {
    return createValidationResult(false, errors);
  }

  return {
    valid: true,
    errors: [],
    data: {
      messageIds: obj.messageIds,
      action: obj.action,
    },
  };
}

// Validate email for summarization
export function validateEmailForSummarize(email: unknown): {
  valid: boolean;
  errors: ValidationError[];
} {
  if (!email || typeof email !== "object") {
    return createValidationResult(false, [
      { field: "email", message: "Email object is required" },
    ]);
  }

  const obj = email as any;
  const errors: ValidationError[] = [];

  // Required fields
  if (!obj.subject || typeof obj.subject !== "string") {
    errors.push({
      field: "subject",
      message: "Email subject is required",
    });
  }

  if (!obj.snippet || typeof obj.snippet !== "string") {
    errors.push({
      field: "snippet",
      message: "Email snippet is required",
    });
  }

  if (!obj.category || typeof obj.category !== "string") {
    errors.push({
      field: "category",
      message: "Email category is required",
    });
  }

  if (errors.length > 0) {
    return createValidationResult(false, errors);
  }

  return createValidationResult(true);
}

// Validate archive request
export function validateArchiveRequest(body: unknown): {
  valid: boolean;
  errors: ValidationError[];
  data?: { messageIds: string[] };
} {
  if (!body || typeof body !== "object") {
    return createValidationResult(false, [
      { field: "body", message: "Request body is required" },
    ]);
  }

  const obj = body as any;
  const errors: ValidationError[] = [];

  if (!Array.isArray(obj.messageIds) || obj.messageIds.length === 0) {
    errors.push({
      field: "messageIds",
      message: "messageIds must be a non-empty array",
    });
  } else if (!obj.messageIds.every((id: any) => typeof id === "string")) {
    errors.push({
      field: "messageIds",
      message: "All message IDs must be strings",
    });
  }

  if (errors.length > 0) {
    return createValidationResult(false, errors);
  }

  return {
    valid: true,
    errors: [],
    data: {
      messageIds: obj.messageIds,
    },
  };
}

// Validate rules update request
export function validateRulesUpdateRequest(body: unknown): {
  valid: boolean;
  errors: ValidationError[];
  data?: { rules: any[] };
} {
  if (!body || typeof body !== "object") {
    return createValidationResult(false, [
      { field: "body", message: "Request body is required" },
    ]);
  }

  const obj = body as any;
  const errors: ValidationError[] = [];

  if (!Array.isArray(obj.rules)) {
    errors.push({
      field: "rules",
      message: "rules must be an array",
    });
  }

  if (errors.length > 0) {
    return createValidationResult(false, errors);
  }

  return {
    valid: true,
    errors: [],
    data: {
      rules: obj.rules,
    },
  };
}
