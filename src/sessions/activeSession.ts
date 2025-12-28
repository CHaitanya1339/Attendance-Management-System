import { ActiveSession, SessionStatus } from "../types/types.js";

let activeSession: ActiveSession = {
  status: SessionStatus.Pending,
  classId: "",
  startedAt: "",
  attendance: {},
};

export function clearActiveSession() {
  activeSession = {
    status: SessionStatus.Pending,
    classId: "",
    startedAt: "",
    attendance: {},
  };
}

export default activeSession;
