import { Response } from "express";
import Class from "../models/ClassModel.js";
import User from "../models/UserModel.js";
import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import {
  ClassNotFoundError,
  ForbiddenRoleCheckError,
  Role,
  UserNotFoundError,
} from "../types/types.js";

export default class StudentController {
  static async getStudents(req: any, res: Response) {
    const user = await User.findById(req._id);
    if (!user)
      return res.status(404).json(generateErrorResponse(UserNotFoundError));
    if (user.role !== Role.Teacher)
      return res
        .status(403)
        .json(generateErrorResponse(ForbiddenRoleCheckError));

    const students = await User.find({ role: Role.Student }).select(
      "_id name email"
    );

    return res.status(200).json(generateSuccessResponse(students));
  }
}
