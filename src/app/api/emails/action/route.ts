import { NextRequest, NextResponse } from "next/server";
import { executeEmailAction } from "@/lib/email-actions";
import { validateEmailActionRequest } from "@/lib/validation";
import { handleApiError, ApiError } from "@/lib/api-helpers";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    logger.logApiCall("POST", "/api/emails/action", "email-action");

    // Validate request
    const validation = validateEmailActionRequest(body);
    if (!validation.valid) {
      const errors = validation.errors.map((e) => `${e.field}: ${e.message}`).join(", ");
      throw new ApiError(errors, 400);
    }

    const { messageIds, action } = validation.data!;

    // Execute action
    const result = await executeEmailAction(
      action as any,
      messageIds
    );

    logger.logApiSuccess("/api/emails/action", `${result.success} successful`);
    return NextResponse.json(result);
  } catch (error) {
    logger.logApiError("/api/emails/action", error, "POST");
    return handleApiError(error, 500);
  }
}
