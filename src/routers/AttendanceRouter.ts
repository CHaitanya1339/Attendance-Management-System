import { Router } from "express";
import { validateJWT } from "../middleware/ValidateToken.js";
import AttendanceController from "../controllers/AttendanceController.js";

const AttendanceRouter = Router();

AttendanceRouter.post(
  "/start",
  validateJWT,
  AttendanceController.startAttendance
);

export default AttendanceRouter;
