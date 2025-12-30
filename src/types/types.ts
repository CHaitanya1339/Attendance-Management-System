import { JwtPayload } from "jsonwebtoken";
import mongoose from "mongoose";
import WebSocket from "ws";
import { Schema } from "zod";
import {
  createClassSchema,
  createStudentSchema,
  getAttendanceSchema,
  loginSchema,
  signupSchema,
} from "./schemas.js";

export enum Role {
  Teacher = "teacher",
  Student = "student",
}
export enum Status {
  Present = "present",
  Absent = "absent",
}

export enum SessionStatus {
  Pending = "Pending",
  Started = "Started",
}
export enum PostReqEndPoints {
  Login = "/login",
  Signup = "/signup",
  CreateClass = "/",
  AddStudent = "/:id/add-student",
  StartAttendance = "/start",
}

export const InvalidSchemaError: string = "Invalid request schema";
export const InvalidMessageSocketError: string = "Invalid message format";
export const AuthError: string = "Unauthorized, token missing or invalid";
export const ForbiddenRoleCheckError: string =
  "Forbidden, teacher access required";
export const ForbiddenStudentRoleCheckError: string =
  "Forbidden, student access required";
export const ForbiddenOwnershipCheckError: string =
  "Forbidden, not class teacher";
export const ForbiddenNotEnrolledError: string =
  "Forbidden, not enrolled in class";
export const ClassNotFoundError: string = "Class not found";
export const UserNotFoundError: string = "User not found";
export const StudentNotFoundError: string = "Student not found";
export const emailExists: string = "Email already exists";
export const classExists: string = "Class already exists";
export const studentExists: string = "Student already exists";
export const emailPasswordError: string = "Invalid email or password";
export const oneClassPerTeacherError: string =
  "A teacher can own only one class";
export const alreadyActiveSessionExists: string =
  "There exists an active session already";
export const Token = "token";
export const UnauthorizedSocketMessage = "Unauthorized or invalid token";
export const ErrorDescriptionMessage = "Error description";
export const teacherOnlyEventError = "Forbidden, teacher event only";
export const studentOnlyEventError = "Forbidden, student event only";
export const noActiveSessionError = "No active attendance session";
export const notYetUpdatedMessage = "not yet updated";
export const attendancePersistedMessage = "Attendance persisted";
export const unknownEventMessage = "Unknown event";
export const defaultSecret = "skdfhqgnrd1324ior8c749n0J*@Y!RTH&#!*";

export interface ActiveSession {
  status: SessionStatus;
  classId: string;
  startedAt: string;
  attendance: Record<string, Status>;
}

export interface User {
  _id?: mongoose.Types.ObjectId;
  name: String;
  email: String;
  password: String;
  role: Role;
}

export interface Class {
  _id?: mongoose.Types.ObjectId;
  className: String;
  teacherId: mongoose.Types.ObjectId;
  studentIds: mongoose.Types.ObjectId[];
}

export interface Attendance {
  _id?: mongoose.Types.ObjectId;
  classId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  status: Status;
}

export interface AuthPayload extends JwtPayload {
  userId: string;
  role: string;
}

export interface UserSocket extends WebSocket {
  userId: string;
  role: string;
}

export interface ActiveSession {
  classId: string;
  startedAt: string;
  attendance: Record<string, Status>;
}

export enum SocketEvent {
  ERROR = "ERROR",
  ATTENDANCE_MARKED = "ATTENDANCE_MARKED",
  EVENT_SUMMARY = "TODAY_SUMMARY",
  MY_ATTENDANCE = "MY_ATTENDANCE",
  DONE = "DONE",
}

export const sameId = (a: any, b: any) => a?.toString() === b?.toString();
