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
  Role,
  sameId,
  StudentNotFoundError,
  UserNotFoundError,
} from "../types/types.js";
import User from "../models/UserModel.js";
import Class from "../models/ClassModel.js";
import mongoose, { Mongoose } from "mongoose";
import Attendance from "../models/AttendanceModel.js";
import { Response } from "express";

export default class ClassController {
  static async createClass(req: any, res: Response) {
    const user = await User.findById(req._id);
    if (!user)
      return res.status(404).json(generateErrorResponse(UserNotFoundError));
    if (user.role !== Role.Teacher)
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenRoleCheckError));
    const cls = await Class.create({
      className: req.body?.className,
      teacherId: req._id,
      studentIds: [],
    });

    return res.status(201).json(generateSuccessResponse(cls));
  }

  static async addStudent(req: any, res: Response) {
    const { studentId } = req.body;
    const classId = req.params.id;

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

    const student = await User.findById(studentId);
    if (!student || student.role !== Role.Student)
      return res.status(404).json(generateErrorResponse(StudentNotFoundError));

    if (!sameId(cls.teacherId, req._id))
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenOwnershipCheckError));

    if (!cls.studentIds.some((id) => sameId(id, studentId))) {
      cls.studentIds.push(new mongoose.Types.ObjectId(studentId));
      await cls.save();
    }

    return res.status(200).json(generateSuccessResponse(cls));
  }

  static async getClassDetails(req: any, res: Response) {
    const user = await User.findById(req._id);
    if (!user)
      return res.status(404).json(generateErrorResponse(UserNotFoundError));

    const cls = await Class.findById(req.params.id);
    if (!cls)
      return res.status(404).json(generateErrorResponse(ClassNotFoundError));

    if (
      (user.role === Role.Teacher && !sameId(cls.teacherId, user._id)) ||
      (user.role === Role.Student &&
        !cls.studentIds.some((id) => sameId(id, user._id)))
    ) {
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenOwnershipCheckError));
    }

    const students = await User.find({ _id: { $in: cls.studentIds } }).select(
      "_id name email"
    );

    return res.status(200).json(
      generateSuccessResponse({
        _id: cls._id,
        className: cls.className,
        teacherId: cls.teacherId,
        students,
      })
    );
  }

  static async getMyAttendance(req: any, res: Response) {
    const classId = req.params.id;

    const userDoc = await User.findById(req._id);
    if (!userDoc) {
      return res.status(404).json(generateErrorResponse(UserNotFoundError));
    }

    if (userDoc.role !== Role.Student) {
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenStudentRoleCheckError));
    }

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      return res.status(404).json(generateErrorResponse(ClassNotFoundError));
    }

    const isEnrolled = classDoc.studentIds.some(
      (id) => id.toString() === req._id.toString()
    );

    if (!isEnrolled) {
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenNotEnrolledError));
    }

    const attendanceDoc = await Attendance.findOne({
      classId,
      studentId: req._id,
    });

    return res.status(200).json(
      generateSuccessResponse({
        classId,
        status: attendanceDoc ? attendanceDoc.status : null,
      })
    );
  }
}
