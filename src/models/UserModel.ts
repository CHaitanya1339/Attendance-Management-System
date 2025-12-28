import mongoose from "mongoose";
import { Role, User as UserType } from "../types/types.js";

const UserSchema = new mongoose.Schema<UserType>({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true
  }
});


const User = mongoose.model("User", UserSchema);

export default User;