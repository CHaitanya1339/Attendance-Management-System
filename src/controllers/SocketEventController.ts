import WebSocket, { WebSocketServer } from "ws";
import Attendance from "../models/AttendanceModel.js";
import Class from "../models/ClassModel.js";
import activeSession from "../sessions/activeSession.js";
import {
  SocketEvent,
  UserSocket,
  Role,
  SessionStatus,
  Status,
  teacherOnlyEventError,
  noActiveSessionError,
  studentOnlyEventError,
  attendancePersistedMessage,
  unknownEventMessage,
  notYetUpdatedMessage,
  UserNotFoundError,
} from "../types/types.js";

export default class SocketEventController {
  private static ensureSession(socket: UserSocket): boolean {
    if (activeSession.status !== SessionStatus.Started) {
      this.error(socket, noActiveSessionError);
      return false;
    }
    return true;
  }

  private static error(socket: UserSocket, message: string) {
    this.send(socket, {
      event: SocketEvent.ERROR,
      data: { message },
    });
  }

  private static send(socket: UserSocket, payload: any) {
    socket.send(JSON.stringify(payload));
  }

  private static broadcast(io: WebSocketServer, payload: any) {
    io.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(payload));
      }
    });
  }

  static defaultHandler(io: WebSocketServer, socket: UserSocket) {
    this.error(socket, unknownEventMessage);
  }

  static async markAttendance(
    io: WebSocketServer,
    socket: UserSocket,
    message: any
  ) {
    if (!socket.userId) {
      return this.error(socket, UserNotFoundError);
    }

    if (socket.role !== Role.Teacher) {
      return this.error(socket, teacherOnlyEventError);
    }

    if (!this.ensureSession(socket)) return;

    const { studentId, status } = message.data;

    activeSession.attendance[studentId] = status;

    this.broadcast(io, {
      event: SocketEvent.ATTENDANCE_MARKED,
      data: { studentId, status },
    });
  }

  static async getEventSummary(io: WebSocketServer, socket: UserSocket) {
    if (!socket.userId) {
      return this.error(socket, UserNotFoundError);
    }

    if (socket.role !== Role.Teacher) {
      return this.error(socket, teacherOnlyEventError);
    }

    if (!this.ensureSession(socket)) return;

    let present = 0;
    let absent = 0;

    Object.values(activeSession.attendance).forEach((s) => {
      if (s === Status.Present) present++;
      if (s === Status.Absent) absent++;
    });

    this.broadcast(io, {
      event: SocketEvent.EVENT_SUMMARY,
      data: {
        present,
        absent,
        total: present + absent,
      },
    });
  }

  static async getMyAttendance(io: WebSocketServer, socket: UserSocket) {
    if (!socket.userId) {
      return this.error(socket, UserNotFoundError);
    }

    if (socket.role !== Role.Student) {
      return this.error(socket, studentOnlyEventError);
    }

    if (!this.ensureSession(socket)) return;

    const status =
      activeSession.attendance[socket.userId] ?? notYetUpdatedMessage;

    this.send(socket, {
      event: SocketEvent.MY_ATTENDANCE,
      data: {
        studentId: socket.userId,
        status,
      },
    });
  }

  static async submitAttendance(io: WebSocketServer, socket: UserSocket) {
    if (!socket.userId) {
      return this.error(socket, UserNotFoundError);
    }

    if (socket.role !== Role.Teacher) {
      return this.error(socket, teacherOnlyEventError);
    }

    if (!this.ensureSession(socket)) return;

    const classDoc = await Class.findById(activeSession.classId);

    if (classDoc) {
      classDoc.studentIds.forEach((id) => {
        const sid = id.toString();
        if (!activeSession.attendance[sid]) {
          activeSession.attendance[sid] = Status.Absent;
        }
      });

      for (const [studentId, status] of Object.entries(
        activeSession.attendance
      )) {
        await Attendance.create({
          classId: activeSession.classId,
          studentId,
          status,
        });
      }
    }

    let present = 0;
    let absent = 0;

    Object.values(activeSession.attendance).forEach((s) => {
      if (s === Status.Present) present++;
      if (s === Status.Absent) absent++;
    });

    this.broadcast(io, {
      event: SocketEvent.DONE,
      data: {
        message: attendancePersistedMessage,
        present,
        absent,
        total: present + absent,
      },
    });

    activeSession.status = SessionStatus.Pending;
    activeSession.classId = "";
    activeSession.startedAt = "";
    activeSession.attendance = {};
  }
}
