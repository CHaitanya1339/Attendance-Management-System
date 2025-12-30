import { Router } from "express";
import AuthController from "../controllers/AuthController.js";
import { validateJWT } from "../middleware/ValidateToken.js";
import { validateBody } from "../middleware/validateRequestBody.js";
import { PostReqEndPoints } from "../types/types.js";
import { loginSchema, signupSchema } from "../types/schemas.js";

const AuthRouter = Router();

AuthRouter.post(
  PostReqEndPoints.Signup,
  validateBody(signupSchema),
  AuthController.signup
);

AuthRouter.post(
  PostReqEndPoints.Login,
  validateBody(loginSchema),
  AuthController.login
);

AuthRouter.get("/me", validateJWT, AuthController.getUserDetails);

export default AuthRouter;
