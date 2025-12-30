import { WebSocketServer } from "ws";
import "dotenv/config";
import {
  ErrorDescriptionMessage,
  InvalidMessageSocketError,
  SessionStatus,
  SocketEvent,
  Token,
  UnauthorizedSocketMessage,
  UserSocket,
} from "../types/types.js";
import { validateSocketJWT } from "./ValidateToken.js";
import { generateSocketResponse } from "../types/GenerateResponse.js";
import { socketResponseSchema } from "../types/schemas.js";
import routeSocket from "../routers/SocketRouter.js";
import activeSession from "../sessions/activeSession.js";

export default function handleSocketEvents(io: WebSocketServer) {
  io.on("connection", (socket: UserSocket, req) => {
    const url = new URL(req.url!, process.env.WEBSOCKET_URL);
    const token = url.searchParams.get(Token);
    const jwtValidated = validateSocketJWT(token, socket);
    if (!jwtValidated) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: UnauthorizedSocketMessage,
      });
      socket.send(JSON.stringify(errorResponse));
      socket.close(1008, "Invalid Token");
    }

    socket.on("message", (message) => {
      const InvalidErrorMessageResponse = generateSocketResponse(
        SocketEvent.ERROR,
        { message: InvalidMessageSocketError }
      );
      try {
        const parsedMessageFromBuffer = JSON.parse(message.toString());
        const parsed = socketResponseSchema.safeParse(parsedMessageFromBuffer);
        if (!parsed.success) {
          socket.send(JSON.stringify(InvalidErrorMessageResponse));
        } else {
          routeSocket(io, socket, parsed.data);
        }
      } catch (error) {
        socket.send(JSON.stringify(InvalidErrorMessageResponse));
      }
    });

    socket.on("close", () => {
      activeSession.status = SessionStatus.Pending;
      activeSession.attendance = {};
      activeSession.classId = "";
      activeSession.startedAt = "";
    });
  });
}
