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
  static async getStudentsOfAClass(req: any, res: any) {
    const userDoc = await User.findById(req._id);

    if (!userDoc) {
      const userNotFoundError = generateErrorResponse(UserNotFoundError);
      res.status(404).json(userNotFoundError);
    } else if (userDoc.role === Role.Student) {
      const forbiddenRoleCheckError = generateErrorResponse(
        ForbiddenRoleCheckError
      );
      res.status(403).json(forbiddenRoleCheckError);
    }

    const classDoc = await Class.findOne({ teacherId: req._id });
    if (!classDoc) {
      const classNotFoundError = generateErrorResponse(ClassNotFoundError);
      res.status(404).json(classNotFoundError);
    } else {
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
      const successResponse = generateSuccessResponse(filteredStudentDetails);
      res.status(200).json(successResponse);
    }
  }
}
