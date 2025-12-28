import mongoose from 'mongoose';
import 'dotenv/config'

export default function connectDB() {
  mongoose
    .connect(process.env.MONGO_DB_URL || '')
    .then(() => {
      console.log("Mongo DB Connected");
    })
    .catch((error) => {
      console.error("Error in connecting to database", error);
    });
}
