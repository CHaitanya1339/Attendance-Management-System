import { Router } from "express";
import AuthController from "../controllers/AuthController.js";
import { validateJWT } from "../middleware/ValidateToken.js";

const AuthRouter = Router();

AuthRouter.post("/signup", (req, res) => {
  AuthController.signup(req, res);
});

AuthRouter.post("/login", (req, res) => {
  AuthController.login(req, res);
});

AuthRouter.get("/me", validateJWT, AuthController.getUserDetails);

export default AuthRouter;
