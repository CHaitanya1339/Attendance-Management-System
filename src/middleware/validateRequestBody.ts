import { Request } from "express";
import { InvalidSchemaError } from "../types/types.js";
import z from "zod";
import { generateErrorResponse } from "../types/GenerateResponse.js";

export const validateBody =
  (schema: z.ZodSchema) => (req: any, res: any, next: any) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(generateErrorResponse(InvalidSchemaError));
    }
    req.body = parsed.data;
    next();
  };
