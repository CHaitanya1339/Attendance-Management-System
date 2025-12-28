import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import {
  createClassSchema,
  createStudentSchema,
  errorResponseSchema,
  successResponseSchema,
} from "../types/schemas.js";
import z from "zod";
import {
  classExists,
  ClassNotFoundError,
  Class as ClassType,
  ForbiddenNotEnrolledError,
  ForbiddenOwnershipCheckError,
  ForbiddenRoleCheckError,
  ForbiddenStudentRoleCheckError,
  InvalidSchemaError,
  oneClassPerTeacherError,
  Role,
  StudentNotFoundError,
  UserNotFoundError,
} from "../types/types.js";
import User from "../models/UserModel.js";
import Class from "../models/ClassModel.js";
import mongoose from "mongoose";
import Attendance from "../models/AttendanceModel.js";

type ErrorResponse = z.infer<typeof errorResponseSchema>;
type SuccessResponse = z.infer<typeof successResponseSchema>;
type CreateClassRequestType = z.infer<typeof createClassSchema>;
type CreateStudentRequestType = z.infer<typeof createStudentSchema>;
export default class ClassController {
  static async createClass(req: any, res: any) {
    const parsed = createClassSchema.safeParse(req.body);

    if (!parsed.success) {
      const errorResponse: ErrorResponse =
        generateErrorResponse(InvalidSchemaError);
      return res.status(400).json(errorResponse);
    }

    const createClassRequest: CreateClassRequestType = parsed.data;
    const checkUser = await User.findById(req._id);
    const checkClass = await Class.findOne({
      className: parsed.data.className.trim(),
    });

    if (!checkUser) {
      const userNotFoundError: ErrorResponse =
        generateErrorResponse(UserNotFoundError);
      return res.status(404).json(userNotFoundError);
    } else if (checkUser.role !== Role.Teacher) {
      const forbiddenError: ErrorResponse = generateErrorResponse(
        ForbiddenRoleCheckError
      );
      return res.status(403).json(forbiddenError);
    }

    if (checkClass) {
      const classExistsResponse: SuccessResponse =
        generateSuccessResponse(classExists);
      return res.status(201).json(classExistsResponse);
    }

    const checkIfTeachAlreadyHasClass = await Class.find({
      teacherId: req._id,
    });
    if (checkIfTeachAlreadyHasClass.length > 0) {
      const teacherAlreadyHasClassError: ErrorResponse = generateErrorResponse(
        oneClassPerTeacherError
      );
      return res.status(400).json(teacherAlreadyHasClassError);
    }

    const newClassData: ClassType = {
      className: createClassRequest.className,
      teacherId: req._id,
      studentIds: [],
    };

    const newClass = await Class.create(newClassData);

    const response: SuccessResponse = generateSuccessResponse(newClass);
    return res.status(201).json(response);
  }

  static async addStudent(req: any, res: any) {
    const parsed = createStudentSchema.safeParse(req.body);

    if (!parsed.success) {
      const errorResponse: ErrorResponse =
        generateErrorResponse(InvalidSchemaError);
      return res.status(400).json(errorResponse);
    }
    const CreateStudentRequest: CreateStudentRequestType = parsed.data;
    const userDoc = await User.findById(req._id);
    if (!userDoc) {
      const userNotFoundError = generateErrorResponse(UserNotFoundError);
      return res.status(404).json(userNotFoundError);
    } else if (userDoc && userDoc.role !== Role.Teacher) {
      const forbiddenError = generateErrorResponse(ForbiddenRoleCheckError);
      return res.status(403).json(forbiddenError);
    }
    let classDoc;
    try {
      classDoc = await Class.findById(req.params.id);
    } catch (error) {
      const classNotFoundResponse = generateErrorResponse(ClassNotFoundError);
      res.status(404).json(classNotFoundResponse);
    }

    if (classDoc && classDoc.teacherId.toString() !== req._id) {
      const ownershipErrorResponse = generateErrorResponse(
        ForbiddenOwnershipCheckError
      );
      res.status(403).json(ownershipErrorResponse);
    } else if (
      classDoc &&
      classDoc.teacherId.toString() === req._id &&
      classDoc.studentIds
        .map((studentsIds) => studentsIds.toString())
        .includes(CreateStudentRequest.studentId)
    ) {
      const successResponse: SuccessResponse =
        generateSuccessResponse(classDoc);
      return res.status(200).json(successResponse);
    } else if (classDoc && classDoc.teacherId.toString() === req._id) {
      try {
        const checkStudentExists = await User.findById(
          CreateStudentRequest.studentId
        );
        if (checkStudentExists) {
          classDoc.studentIds.push(
            new mongoose.Types.ObjectId(CreateStudentRequest.studentId)
          );
          await classDoc.save();
        }
        const successResponse: SuccessResponse =
          generateSuccessResponse(classDoc);
        return res.status(201).json(successResponse);
      } catch (error) {
        const studentNotFoundError =
          generateErrorResponse(StudentNotFoundError);
        return res.status(404).json(studentNotFoundError);
      }
    }
  }

  static async getClassDetails(req: any, res: any) {
    let userDoc;
    let classDoc;

    try {
      userDoc = await User.findById(req._id);
      if (!userDoc) {
        const userNotFoundError = generateErrorResponse(UserNotFoundError);
        return res.status(404).json(userNotFoundError);
      }

      try {
        classDoc = await Class.findById(req.params.id);
      } catch (error) {
        const classNotFoundError = generateErrorResponse(ClassNotFoundError);
        return res.status(404).json(classNotFoundError);
      }

      if (
        (userDoc.role === Role.Teacher &&
          classDoc?.teacherId.toString() !== userDoc._id.toString()) ||
        (userDoc.role === Role.Student &&
          !classDoc?.studentIds
            .map((id) => id.toString())
            .includes(userDoc._id.toString()))
      ) {
        const ownershipErrorResponse = generateErrorResponse(
          ForbiddenOwnershipCheckError
        );
        return res.status(403).json(ownershipErrorResponse);
      } else if (classDoc) {
        const studentDetails = await Promise.all(
          classDoc.studentIds.map(async (id) => {
            const studentDoc = await User.findById(id);

            if (!studentDoc) return null;

            return {
              _id: studentDoc._id,
              name: studentDoc.name,
              email: studentDoc.email,
            };
          })
        );
        const filteredStudentDetails = studentDetails.filter(Boolean);
        const payload = {
          _id: classDoc?._id,
          className: classDoc?.className,
          teacherId: classDoc?.teacherId,
          students: filteredStudentDetails,
        };

        const successResponse = generateSuccessResponse(payload);
        res.status(200).json(successResponse);
      }
    } catch (error) {
      const errorResponse = generateErrorResponse(UserNotFoundError);
      res.status(404).json(errorResponse);
    }
  }

  static async getMyAttendance(req: any, res: any) {
    const classId = req.params.id;
    let classDoc;
    try {
      classDoc = await Class.findById(classId);
    } catch (error) {
      const classNotFoundError = generateErrorResponse(ClassNotFoundError);
      return res.status(404).json(classNotFoundError);
    }

    if (classDoc) {
      const userDoc = await User.findById(req._id);
      if (userDoc?.role === Role.Teacher) {
        const forbiddenError = generateErrorResponse(
          ForbiddenStudentRoleCheckError
        );
        return res.status(403).json(forbiddenError);
      } else if (
        !classDoc.studentIds.map((id) => id.toString()).includes(req._id)
      ) {
        const forbiddenNotEnrolledError = generateErrorResponse(
          ForbiddenNotEnrolledError
        );
        return res.status(403).json(forbiddenNotEnrolledError);
      }
    }

    const attendanceDoc = await Attendance.findOne({ studentId: req._id });
    const successPayload = {
      classId: req.params.id,
      status: !attendanceDoc ? null : attendanceDoc.status,
    };

    const successResponse = await generateSuccessResponse(successPayload);

    res.status(200).json(successResponse);
  }
}
