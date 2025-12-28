import Class from "../models/ClassModel.js";
import User from "../models/UserModel.js";
import activeSession from "../sessions/activeSession.js";
import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import { getAttendanceSchema } from "../types/schemas.js";
import {
  alreadyActiveSessionExists,
  ClassNotFoundError,
  ForbiddenOwnershipCheckError,
  ForbiddenRoleCheckError,
  InvalidSchemaError,
  Role,
  SessionStatus,
  UserNotFoundError,
} from "../types/types.js";

export default class AttendanceController {
  static async startAttendance(req: any, res: any) {
    console.log("Request body", req.body);
    const parsed = getAttendanceSchema.safeParse(req.body);
    if (!parsed.success) {
      console.log("Parsed Data", parsed.data);
      const invalidSchemaError = generateErrorResponse(InvalidSchemaError);
      return res.status(345).json(invalidSchemaError);
    }
    const userId = req._id;

    const userDoc = await User.findById(userId);
    if (!userDoc) {
      const userNotFoundError = generateErrorResponse(UserNotFoundError);
      return res.status(404).json(userNotFoundError);
    }
    let classDoc;
    try {
      classDoc = await Class.findById(parsed.data.classId);
    } catch (error) {
      const classNotFoundError = generateErrorResponse(ClassNotFoundError);
      return res.status(404).json(classNotFoundError);
    }
    if (userDoc.role === Role.Student) {
      const forbiddenRoleCheckError = generateErrorResponse(
        ForbiddenRoleCheckError
      );
      return res.status(403).json(forbiddenRoleCheckError);
    }
    if (classDoc && classDoc.teacherId.toString() !== userId) {
      const forbiddenOwnershipCheckError = generateErrorResponse(
        ForbiddenOwnershipCheckError
      );
      return res.status(403).json(forbiddenOwnershipCheckError);
    }

    if (activeSession.status === SessionStatus.Started) {
      const sessionExistsSuccessResponse = generateSuccessResponse(
        alreadyActiveSessionExists
      );
      return res.status(200).json(sessionExistsSuccessResponse);
    } else {
      activeSession.status = SessionStatus.Started;
      activeSession.classId = parsed.data.classId;
      activeSession.startedAt = new Date().toISOString();
      const payload = {
        classId: activeSession.classId,
        startedAt: activeSession.startedAt,
      };
      const successResponse = generateSuccessResponse(payload);
      return res.status(200).json(successResponse);
    }
  }
}
