import { Router } from "express";
import { validateJWT } from "../middleware/ValidateToken.js";
import StudentController from "../controllers/StudentController.js";

const StudentRouter = Router();

StudentRouter.get("/", validateJWT, StudentController.getStudentsOfAClass);

export default StudentRouter;
