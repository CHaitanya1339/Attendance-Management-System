import {
  errorResponseSchema,
  loginSchema,
  signupSchema,
} from "../types/schemas.js";
import { successResponseSchema } from "../types/schemas.js";
import z, { email, success } from "zod";
import jwt from "jsonwebtoken";
import {
  defaultSecret,
  emailExists,
  emailPasswordError,
  UserNotFoundError,
} from "../types/types.js";
import {
  generateErrorResponse,
  generateSuccessResponse,
} from "../types/GenerateResponse.js";
import bcrypt from "bcrypt";
import { Response } from "express";
import User from "../models/UserModel.js";

type SuccessResponse = z.infer<typeof successResponseSchema>;
type ErrorResponse = z.infer<typeof errorResponseSchema>;
type SignupRequest = z.infer<typeof signupSchema>;
type LoginRequest = z.infer<typeof loginSchema>;

export default class AuthController {
  static async signup(req: any, res: Response) {
    const body = req.body;

    const existing = await User.findOne({ email: body.email });
    if (existing) {
      return res.status(400).json(generateErrorResponse(emailExists));
    }

    const hashed = await bcrypt.hash(body.password, 10);
    const user: any = await User.create({ ...body, password: hashed });

    return res.status(201).json(
      generateSuccessResponse({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
    );
  }

  static async login(req: any, res: Response) {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || typeof user.password !== "string") {
      return res.status(400).json(generateErrorResponse(emailPasswordError));
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(400).json(generateErrorResponse(emailPasswordError));
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.SECRET_KEY || defaultSecret,
      { expiresIn: "7d" }
    );

    return res.status(200).json(generateSuccessResponse({ token }));
  }

  static async getUserDetails(req: any, res: Response) {
    const user = await User.findById(req._id);
    if (!user) {
      return res.status(404).json(generateErrorResponse(UserNotFoundError));
    }

    return res.status(200).json(
      generateSuccessResponse({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      })
    );
  }
}
