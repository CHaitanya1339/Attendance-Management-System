import { Router } from "express";
import { validateJWT } from "../middleware/ValidateToken.js";
import ClassController from "../controllers/ClassController.js";
import { PostReqEndPoints } from "../types/types.js";
import { validateBody } from "../middleware/validateRequestBody.js";
import { createClassSchema, createStudentSchema } from "../types/schemas.js";

const ClassRouter = Router();

ClassRouter.post(
  PostReqEndPoints.CreateClass,
  validateJWT,
  validateBody(createClassSchema),
  ClassController.createClass
);
ClassRouter.get("/:id", validateJWT, ClassController.getClassDetails);
ClassRouter.post(
  PostReqEndPoints.AddStudent,
  validateJWT,
  validateBody(createStudentSchema),
  ClassController.addStudent
);
ClassRouter.get(
  "/:id/my-attendance",
  validateJWT,
  ClassController.getMyAttendance
);

export default ClassRouter;
