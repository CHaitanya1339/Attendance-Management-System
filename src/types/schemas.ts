import mongoose from "mongoose";
import z from "zod";

export const Role = {
  Teacher: "teacher",
  Student: "student",
} as const;

export const signupSchema = z.object({
  name: z.string().min(1),
  email: z.email(),
  password: z.string().min(6),
  role: z.enum(Role),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export const createClassSchema = z.object({
  className: z.string(),
});

export const createStudentSchema = z.object({
  studentId: z.string(),
});

export const getAttendanceSchema = z.object({
  classId: z.string(),
});

export const successResponseSchema = z.object({
  success: z.boolean().default(true),
  data: z.any().optional(),
});

export const socketResponseSchema = z.object({
  event: z.string(),
  data: z.any().optional(),
});

export const errorResponseSchema = z.object({
  success: z.boolean().default(false),
  error: z.string(),
});
