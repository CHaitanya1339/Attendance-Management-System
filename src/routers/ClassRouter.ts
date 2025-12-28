import { Router } from "express";
import { validateJWT } from "../middleware/ValidateToken.js";
import ClassController from "../controllers/ClassController.js";

const ClassRouter = Router();

ClassRouter.post("/", validateJWT, ClassController.createClass);
ClassRouter.get("/:id", validateJWT, ClassController.getClassDetails);
ClassRouter.post("/:id/add-student", validateJWT, ClassController.addStudent);
ClassRouter.get(
  "/:id/my-attendance",
  validateJWT,
  ClassController.getMyAttendance
);

export default ClassRouter;
