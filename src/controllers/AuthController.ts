import {
  errorResponseSchema,
  loginSchema,
  signupSchema,
} from "../types/schemas.js";
import { successResponseSchema } from "../types/schemas.js";
import z, { email, success } from "zod";
import jwt from "jsonwebtoken";
import {
  emailExists,
  emailPasswordError,
  InvalidSchemaError,
  UserNotFoundError,
} from "../types/types.js";
import User from "../models/UserModel.js";
import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import bcrypt from "bcrypt";

type SuccessResponse = z.infer<typeof successResponseSchema>;
type ErrorResponse = z.infer<typeof errorResponseSchema>;
type SignupRequest = z.infer<typeof signupSchema>;

export default class AuthController {
  static async signup(req: any, res: any) {
    const parsed = signupSchema.safeParse(req.body);

    if (!parsed.success) {
      const errorResponse: ErrorResponse =
        generateErrorResponse(InvalidSchemaError);
      return res.status(400).json(errorResponse);
    }

    const userData: SignupRequest = parsed.data;

    const userDoc = await User.findOne({ email: userData.email });

    if (userDoc) {
      const studentAlreadyExistsResponse: SuccessResponse =
        generateSuccessResponse(emailExists);
      return res.status(400).json(studentAlreadyExistsResponse);
    }
    userData.password = await bcrypt.hash(userData.password, 10);
    const newUser = await User.create(userData);

    const response: SuccessResponse = generateSuccessResponse({
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    });

    return res.status(201).json(response);
  }

  static async login(req: any, res: any) {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      const errorResponse: ErrorResponse =
        generateErrorResponse(InvalidSchemaError);
      return res.status(400).json(errorResponse);
    }

    const { email, password } = parsed.data;

    const userDoc = await User.findOne({ email: email });

    if (!userDoc) {
      const userNotFoundError: ErrorResponse =
        generateErrorResponse(UserNotFoundError);
      return res.status(404).json(userNotFoundError);
    }

    if (!userDoc || typeof userDoc.password !== "string") {
      const errorResponse: ErrorResponse =
        generateErrorResponse(emailPasswordError);
      return res.status(400).json(errorResponse);
    }
    const passwordMatch = await bcrypt.compare(password, userDoc.password);
    if (!passwordMatch) {
      const errorResponse: ErrorResponse =
        generateErrorResponse(emailPasswordError);
      return res.status(400).json(errorResponse);
    }
    const token = jwt.sign(
      {
        userId: userDoc._id,
        role: userDoc.role,
      },
      process.env.SECRET_KEY || "default_secret",
      { expiresIn: "7d" }
    );
    const response: SuccessResponse = generateSuccessResponse({ token });
    return res.status(200).json(response);
  }

  static async getUserDetails(req: any, res: any) {
    const userDoc = await User.findById(req._id);
    if (!userDoc) {
      const errorResponse = generateErrorResponse(UserNotFoundError);
      return res.status(404).json(errorResponse);
    } else {
      const successResponse = generateSuccessResponse({
        _id: userDoc._id,
        name: userDoc.name,
        email: userDoc.email,
        role: userDoc.role,
      });

      return res.status(200).json(successResponse);
    }
  }
}
