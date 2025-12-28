import e from "express";
import connectDB from "./middleware/MongoDBClient.js";
import "dotenv/config";
import AuthRouter from "./routers/AuthRouter.js";
import jwt from "jsonwebtoken";
import ClassRouter from "./routers/ClassRouter.js";
import StudentRouter from "./routers/StudentRouter.js";
import AttendanceRouter from "./routers/AttendanceRouter.js";
import { WebSocketServer } from "ws";
import handleSocketEvents from "./middleware/WebSocketInitalization.js";

const app = e();
app.use(e.json());

connectDB();

app.use("/auth", AuthRouter);
app.use("/class", ClassRouter);
app.use("/students", StudentRouter);
app.use("/attendance", AttendanceRouter);

app.listen(process.env.EXPRESS_PORT || 8080, () => {
  console.log(
    `Express Server is running on port ${process.env.EXPRESS_PORT || 8080}`
  );
});

const io = new WebSocketServer({
  port: Number(process.env.WEBSOCKET_PORT) || 3000,
});

handleSocketEvents(io);
