import { NextResponse } from "next/server";
import type { Session } from "next-auth";

export interface ApiErrorResponse {
  error: string;
  status?: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export class ApiError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500
  ) {
    super(message);
  }
}

// Centralized error handler for API routes
export function handleApiError(error: unknown, defaultStatus: number = 500) {
  if (error instanceof ApiError) {
    console.error(`[API Error] ${error.statusCode}: ${error.message}`);
    return NextResponse.json(
      { error: error.message },
      { status: error.statusCode }
    );
  }

  if (error instanceof Error) {
    console.error(`[API Error] ${defaultStatus}: ${error.message}`);
    return NextResponse.json(
      { error: error.message },
      { status: defaultStatus }
    );
  }

  const message = String(error);
  console.error(`[API Error] ${defaultStatus}: ${message}`);
  return NextResponse.json(
    { error: message || "Internal server error" },
    { status: defaultStatus }
  );
}

// Require valid session before processing request
export function requireAuth(session: Session | null) {
  if (!session?.user?.email) {
    throw new ApiError("Unauthorized", 401);
  }
  return session;
}

// Validate request body has required fields
export function validateRequestBody<T>(
  body: unknown,
  schema: (body: unknown) => body is T
): T {
  if (!schema(body)) {
    throw new ApiError("Invalid request body", 400);
  }
  return body as T;
}

// Type-safe response builder
export function buildSuccessResponse<T>(data: T) {
  return NextResponse.json({ success: true, data }, { status: 200 });
}

export function buildErrorResponse(message: string, statusCode: number = 400) {
  return NextResponse.json({ error: message }, { status: statusCode });
}

// Helper to validate array of message IDs
export function validateMessageIds(ids: unknown): ids is string[] {
  return (
    Array.isArray(ids) &&
    ids.length > 0 &&
    ids.every((id) => typeof id === "string" && id.length > 0)
  );
}
