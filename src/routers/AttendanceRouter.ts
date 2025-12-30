import { Router } from "express";
import { validateJWT } from "../middleware/ValidateToken.js";
import AttendanceController from "../controllers/AttendanceController.js";
import { PostReqEndPoints } from "../types/types.js";
import { validateBody } from "../middleware/validateRequestBody.js";
import { getAttendanceSchema } from "../types/schemas.js";

const AttendanceRouter = Router();

AttendanceRouter.post(
  PostReqEndPoints.StartAttendance,
  validateJWT,
  validateBody(getAttendanceSchema),
  AttendanceController.startAttendance
);

export default AttendanceRouter;
