import crypto from "node:crypto";

const MAX_AGORA_UID = 2147483647; // 2^31 - 1 (fits Postgres INT4 & Agora uint32)

// Deterministic 31-bit positive integer derived from userId
export const hashUserIdToAgoraUid = (userId) => {
  const digest = crypto.createHash("sha256").update(String(userId)).digest();
  const val = digest.readUInt32BE(0) & 0x7fffffff;
  return val === 0 ? 1 : val;
};

/**
 * Resolve a collision-free Agora UID for (sessionId, userId) given existing
 * attendance records in the same session.
 */
export const resolveAgoraUidForUser = (userId, sessionAttendances = []) => {
  const usedByOthers = new Set();
  let existingSelfUid = null;

  for (const att of sessionAttendances) {
    if (att.agoraUid == null) continue;
    if (att.userId === userId) {
      existingSelfUid = att.agoraUid;
    } else {
      usedByOthers.add(att.agoraUid);
    }
  }

  if (existingSelfUid != null && !usedByOthers.has(existingSelfUid)) {
    return existingSelfUid;
  }

  let candidate = hashUserIdToAgoraUid(userId);
  while (usedByOthers.has(candidate)) {
    candidate = candidate >= MAX_AGORA_UID ? 1 : candidate + 1;
  }
  return candidate;
};
