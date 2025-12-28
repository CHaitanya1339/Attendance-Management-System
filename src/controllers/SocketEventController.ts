import { WebSocketServer, WebSocket } from "ws";
import z from "zod";
import { socketResponseSchema } from "../types/schemas.js";
import {
  Attendance as AttendanceType,
  attendancePersistedMessage,
  ClassNotFoundError,
  ErrorDescriptionMessage,
  noActiveSessionError,
  notYetUpdatedMessage,
  Role,
  SocketEvent,
  Status,
  StudentNotFoundError,
  studentOnlyEventError,
  teacherOnlyEventError,
  UserSocket,
  unknownEventMessage,
  SessionStatus,
} from "../types/types.js";
import { generateSocketResponse } from "../types/GenerateResponse.js";
import activeSession, {
  clearActiveSession,
} from "../sessions/activeSession.js";
import User from "../models/UserModel.js";
import Class from "../models/ClassModel.js";
import mongoose from "mongoose";
import Attendance from "../models/AttendanceModel.js";

type Response = z.infer<typeof socketResponseSchema>;

export default class SocketEventController {
  static broadcastMessage(io: WebSocketServer, message: Response) {
    io.clients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send(JSON.stringify(message));
      }
    });
  }

  static async markAttendance(
    io: WebSocketServer,
    socket: UserSocket,
    message: Response
  ) {
    if (socket.role !== Role.Teacher) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: teacherOnlyEventError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    try {
      const studentDoc = await User.findById(message.data.studentId);
      const classDoc = await Class.findOne({ teacherId: socket.userId });
      if (!classDoc) {
        const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
          message: ErrorDescriptionMessage,
          reason: ClassNotFoundError,
        });
        socket.send(JSON.stringify(errorResponse));
        return;
      }
      if (
        !studentDoc ||
        (studentDoc && studentDoc.role === Role.Teacher) ||
        !classDoc?.studentIds
          .map((id) => id.toString())
          .includes(message.data.studentId)
      ) {
        const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
          message: ErrorDescriptionMessage,
          reason: StudentNotFoundError,
        });
        socket.send(JSON.stringify(errorResponse));
        return;
      }
    } catch (error) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: ErrorDescriptionMessage,
        reason: StudentNotFoundError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    if (!activeSession) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: noActiveSessionError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    activeSession.attendance[message.data.studentId] = message.data.status;
    const broadcastPayload = generateSocketResponse(
      SocketEvent.ATTENDANCE_MARKED,
      message.data
    );
    this.broadcastMessage(io, broadcastPayload);
    return;
  }

  static async getEventSummary(
    io: WebSocketServer,
    socket: UserSocket,
    message: Response
  ) {
    if (socket.role !== Role.Teacher) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: teacherOnlyEventError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    if (activeSession.status === SessionStatus.Pending) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: noActiveSessionError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    const classDoc = await Class.findOne({ teacherId: socket.userId });
    if (!classDoc) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: ErrorDescriptionMessage,
        reason: ClassNotFoundError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    const statusCountMap: Map<Status, number> = new Map();

    Object.values(activeSession.attendance).forEach((status) => {
      if (status === Status.Present || status === Status.Absent) {
        statusCountMap.set(status, (statusCountMap.get(status) ?? 0) + 1);
      }
    });

    const totalCount = {
      present: statusCountMap.get(Status.Present) ?? 0,
      absent: statusCountMap.get(Status.Absent) ?? 0,
      total: Array.from(statusCountMap.values()).reduce(
        (sum, count) => sum + count,
        0
      ),
    };
    const broadcastPayload = generateSocketResponse(
      SocketEvent.EVENT_SUMMARY,
      totalCount
    );
    this.broadcastMessage(io, broadcastPayload);
    return;
  }

  static async getMyAttendance(
    io: WebSocketServer,
    socket: UserSocket,
    message: Response
  ) {
    if (socket.role !== Role.Student) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: studentOnlyEventError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    const payload = {
      status: activeSession.attendance[socket.userId] ?? notYetUpdatedMessage,
    };
    const successResponse = generateSocketResponse(
      SocketEvent.MY_ATTENDANCE,
      payload
    );
    console.log("payload", payload);
    socket.send(JSON.stringify(successResponse));
    return;
  }

  static async submitAttendance(
    io: WebSocketServer,
    socket: UserSocket,
    message: Response
  ) {
    if (socket.role !== Role.Teacher) {
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: teacherOnlyEventError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }

    if (activeSession.status === SessionStatus.Pending) {
      console.log("coming inside");
      const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
        message: noActiveSessionError,
      });
      socket.send(JSON.stringify(errorResponse));
      return;
    }
    let classDoc;
    try {
      classDoc = await Class.findOne({ teacherId: socket.userId });
      if (!classDoc) {
        const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
          message: ErrorDescriptionMessage,
          reason: ClassNotFoundError,
        });
        socket.send(JSON.stringify(errorResponse));
      }
    } catch (error) {
      if (!classDoc) {
        const errorResponse = generateSocketResponse(SocketEvent.ERROR, {
          message: ErrorDescriptionMessage,
          reason: ClassNotFoundError,
        });
        socket.send(JSON.stringify(errorResponse));
      }
    }

    const studentIds = classDoc?.studentIds;
    const currentActiveSessionAttendance = activeSession.attendance;
    const markedStudentsForAttendance = Object.keys(
      currentActiveSessionAttendance
    );
    studentIds
      ?.map((id) => id.toString())
      .forEach((id) => {
        if (!markedStudentsForAttendance.includes(id)) {
          activeSession.attendance[id] = Status.Absent;
        }
      });
    const studentStatuses = Object.values(currentActiveSessionAttendance);
    let attendanceEntries: AttendanceType[] = [];
    const classId = classDoc?._id || new mongoose.Types.ObjectId();
    classDoc?.studentIds.forEach((id) => {
      const entry: AttendanceType = {
        classId: classId,
        studentId: id,
        status: currentActiveSessionAttendance[id.toString()],
      };
      attendanceEntries.push(entry);
    });
    const payload = {
      message: attendancePersistedMessage,
      present: studentStatuses.filter((status) => status === Status.Present)
        .length,
      absent: studentStatuses.filter((status) => status === Status.Absent)
        .length,
      total: studentStatuses.filter(
        (status) => status === Status.Present || status === Status.Absent
      ).length,
    };
    const response = generateSocketResponse(SocketEvent.DONE, payload);
    this.broadcastMessage(io, response);
    clearActiveSession();
    await Attendance.insertMany(attendanceEntries);
  }

  static defaultHandler(
    io: WebSocketServer,
    socket: UserSocket,
    message: Response
  ) {
    const response = generateSocketResponse(SocketEvent.ERROR, {
      message: unknownEventMessage,
    });
    socket.send(JSON.stringify(response));
  }
}
