import mongoose from "mongoose";
import { Attendance as AttendanceType} from "../types/types.js";


const AttendanceSchema = new mongoose.Schema<AttendanceType>({
  classId: {
    type: mongoose.Types.ObjectId,
    required: true,
  },
  studentId: {
    type: mongoose.Types.ObjectId,
    required: true,
    unique: true,
  },
  status: {
    type: String,
    required: true,
  },
});


const Attendance = mongoose.model("Attendance", AttendanceSchema);

export default Attendance;