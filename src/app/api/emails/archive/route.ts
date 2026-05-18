import { NextRequest, NextResponse } from "next/server";
import { executeEmailAction } from "@/lib/email-actions";
import { validateArchiveRequest } from "@/lib/validation";
import { handleApiError, ApiError } from "@/lib/api-helpers";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    logger.logApiCall("POST", "/api/emails/archive", "archive");

    // Validate request
    const validation = validateArchiveRequest(body);
    if (!validation.valid) {
      const errors = validation.errors.map((e) => `${e.field}: ${e.message}`).join(", ");
      throw new ApiError(errors, 400);
    }

    const { messageIds } = validation.data!;

    // Execute archive action
    const result = await executeEmailAction("archive", messageIds);

    logger.logApiSuccess("/api/emails/archive", `${result.success} archived`);
    return NextResponse.json(result);
  } catch (error) {
    logger.logApiError("/api/emails/archive", error, "POST");
    return handleApiError(error, 500);
  }
}
