import jwt from "jsonwebtoken";
import "dotenv/config";
import z from "zod";
import { errorResponseSchema, socketResponseSchema } from "../types/schemas.js";
import {
  generateErrorResponse,
  generateSocketResponse,
} from "../types/GenerateResponse.js";
import {
  AuthError,
  AuthPayload,
  SocketEvent,
  UnauthorizedSocketMessage,
  UserSocket,
} from "../types/types.js";
import WebSocket from "ws";
import { Request, Response } from "express";

type ErrorResponse = z.infer<typeof errorResponseSchema>;
type SocketResponse = z.infer<typeof socketResponseSchema>;
export function validateJWT(req: any, res: Response, next: any) {
  try {
    const errorResponse: ErrorResponse = generateErrorResponse(AuthError);
    const token = req.headers.authorization;
    if (!token) {
      return res.status(401).json(errorResponse);
    }
    const payload = jwt.verify(
      token,
      process.env.SECRET_KEY as string
    ) as AuthPayload;
    if (!payload.userId || !payload.role) {
      return res.status(400).json(errorResponse);
    }
    req._id = payload.userId;
    next();
  } catch (error) {
    return res.status(401).json(generateErrorResponse(AuthError));
  }
}

export function validateSocketJWT(token: string | null, socket: WebSocket) {
  const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
    message: UnauthorizedSocketMessage,
  });
  if (!token) {
    socket.send(JSON.stringify(errorResponse));
    socket.close(1008, "Invalid Token");
    return false;
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.SECRET_KEY as string
    ) as AuthPayload;
    if (!payload.userId || !payload.role) {
      socket.send(JSON.stringify(errorResponse));
      socket.close(1008, "Unauthorized");
      return false;
    }
    (socket as UserSocket).userId = payload.userId;
    (socket as UserSocket).role = payload.role;
  } catch {
    socket.send(JSON.stringify(errorResponse));
    socket.close(1008, "Invalid Token");
    return false;
  }

  return true;
}
