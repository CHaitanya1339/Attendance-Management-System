import mongoose from "mongoose";
import { Class as ClassType } from "../types/types.js";


const ClassSchema = new mongoose.Schema<ClassType>({
  className: {
    type: String,
    required: true,
  },
  teacherId: {
    type: mongoose.Types.ObjectId,
    required: true,
    unique: true,
  },
  studentIds: {
    type: [mongoose.Types.ObjectId],
    required: true,
  },
});


const Class = mongoose.model("Class", ClassSchema);

export default Class;