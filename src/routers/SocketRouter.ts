import WebSocket, { WebSocketServer } from "ws";
import z from "zod";
import { socketResponseSchema } from "../types/schemas.js";
import { SocketEvent, UserSocket } from "../types/types.js";
import SocketEventController from "../controllers/SocketEventController.js";
type Response = z.infer<typeof socketResponseSchema>;
export default function routeSocket(
  io: WebSocketServer,
  socket: UserSocket,
  message: Response
) {
  const event = message.event;

  switch (event) {
    case SocketEvent.ATTENDANCE_MARKED:
      SocketEventController.markAttendance(io, socket, message);
      break;
    case SocketEvent.EVENT_SUMMARY:
      SocketEventController.getEventSummary(io, socket);
      break;
    case SocketEvent.MY_ATTENDANCE:
      SocketEventController.getMyAttendance(io, socket);
      break;
    case SocketEvent.DONE:
      SocketEventController.submitAttendance(io, socket);
      break;

    default:
      SocketEventController.defaultHandler(io, socket);
  }
}
