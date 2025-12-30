import z from "zod";
import Class from "../models/ClassModel.js";
import User from "../models/UserModel.js";
import activeSession from "../sessions/activeSession.js";
import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import {
  errorResponseSchema,
  getAttendanceSchema,
  successResponseSchema,
} from "../types/schemas.js";
import {
  alreadyActiveSessionExists,
  ClassNotFoundError,
  ForbiddenOwnershipCheckError,
  ForbiddenRoleCheckError,
  InvalidSchemaError,
  Role,
  sameId,
  SessionStatus,
  UserNotFoundError,
} from "../types/types.js";
import { Response } from "express";

type AttendanceSchemaRequest = z.infer<typeof getAttendanceSchema>;
type ErrorResponse = z.infer<typeof errorResponseSchema>;
type SuccessResponse = z.infer<typeof successResponseSchema>;

export default class AttendanceController {
  static async startAttendance(req: any, res: Response) {
    const { classId } = req.body;

    const user = await User.findById(req._id);
    if (!user)
      return res.status(404).json(generateErrorResponse(UserNotFoundError));
    if (user.role !== Role.Teacher)
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenRoleCheckError));

    const cls = await Class.findById(classId);
    if (!cls)
      return res.status(404).json(generateErrorResponse(ClassNotFoundError));
    if (!sameId(cls.teacherId, req._id))
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenOwnershipCheckError));

    if (
      activeSession.status === SessionStatus.Started &&
      sameId(activeSession.classId, classId)
    ) {
      return res
        .status(200)
        .json(generateSuccessResponse(alreadyActiveSessionExists));
    }

    activeSession.status = SessionStatus.Started;
    activeSession.classId = classId;
    activeSession.attendance = {};
    activeSession.startedAt = new Date().toISOString();

    return res.status(200).json(
      generateSuccessResponse({
        classId,
        startedAt: activeSession.startedAt,
      })
    );
  }
}
