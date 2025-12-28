import { success } from "zod";
import {
  errorResponseSchema,
  socketResponseSchema,
  successResponseSchema,
} from "./schemas.js";

export function generateSuccessResponse<T>(data: T) {
  return successResponseSchema.parse({
    success: true,
    data: data,
  });
}

export function generateErrorResponse(message: string) {
  return errorResponseSchema.parse({
    success: false,
    error: message,
  });
}

export function generateSocketResponse<T>(eventName: string, data: T) {
  return socketResponseSchema.parse({
    event: eventName,
    data: data,
  });
}
