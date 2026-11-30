/**
 * Pure helpers to map Agora remote streams (keyed by agoraUid) with
 * authoritative user metadata from REST directory + Socket.IO room state.
 */

export function buildParticipantMaps(directoryList = [], socketParticipantsMap = {}) {
  const byUid = new Map();
  const byUserId = new Map();

  for (const item of directoryList) {
    if (!item) continue;
    if (item.userId) byUserId.set(item.userId, item);
    if (item.agoraUid != null) byUid.set(Number(item.agoraUid), item);
  }

  for (const sp of Object.values(socketParticipantsMap)) {
    if (!sp) continue;
    const prev = (sp.userId && byUserId.get(sp.userId)) || (sp.agoraUid != null && byUid.get(Number(sp.agoraUid))) || {};
    const merged = {
      ...prev,
      ...sp,
      fullName: sp.fullName || sp.name || prev.fullName || null,
    };
    if (merged.userId) byUserId.set(merged.userId, merged);
    if (merged.agoraUid != null) byUid.set(Number(merged.agoraUid), merged);
  }

  return { byUid, byUserId };
}

export function mergeRemoteParticipants({
  remoteUsers = [],
  directoryList = [],
  socketParticipantsMap = {},
  localUserId = null,
  localAgoraUid = null,
  teacherId = null,
}) {
  const { byUid } = buildParticipantMaps(directoryList, socketParticipantsMap);
  const result = [];
  const seenUserIds = new Set();
  const seenUids = new Set();

  if (localUserId) seenUserIds.add(localUserId);
  if (localAgoraUid != null) seenUids.add(Number(localAgoraUid));

  // 1. Anchor every active Agora stream by its exact numeric uid (never by array index)
  for (const agoraUser of remoteUsers) {
    const uid = Number(agoraUser.uid);
    if (seenUids.has(uid)) continue;
    seenUids.add(uid);

    const info = byUid.get(uid) || null;
    const userId = info?.userId || null;
    if (userId && seenUserIds.has(userId)) continue;
    if (userId) seenUserIds.add(userId);

    const socketInfo = userId ? socketParticipantsMap[userId] : null;
    const role = info?.role || (userId && teacherId && userId === teacherId ? 'TEACHER' : null);

    result.push({
      key: userId || `uid:${uid}`,
      userId,
      agoraUid: uid,
      fullName: info?.fullName || null,
      avatarUrl: info?.avatarUrl || null,
      role,
      agoraUser,
      isMicOn: socketInfo?.micOn ?? true,
      isVideoOn: Boolean(agoraUser.videoTrack),
      inAgora: true,
      inSocket: Boolean(socketInfo),
    });
  }

  // 2. Include Socket.IO participants who haven't joined/published in Agora yet
  for (const sp of Object.values(socketParticipantsMap)) {
    if (!sp || !sp.userId) continue;
    if (seenUserIds.has(sp.userId)) continue;
    if (sp.agoraUid != null && seenUids.has(Number(sp.agoraUid))) continue;

    seenUserIds.add(sp.userId);
    if (sp.agoraUid != null) seenUids.add(Number(sp.agoraUid));

    const role = sp.role || (teacherId && sp.userId === teacherId ? 'TEACHER' : null);

    result.push({
      key: sp.userId,
      userId: sp.userId,
      agoraUid: sp.agoraUid ?? null,
      fullName: sp.fullName || sp.name || null,
      avatarUrl: sp.avatarUrl || null,
      role,
      agoraUser: null,
      isMicOn: sp.micOn ?? true,
      isVideoOn: false,
      inAgora: false,
      inSocket: true,
    });
  }

  // Deterministic ordering independent of join order: Teacher first, then fullName, then key
  result.sort((a, b) => {
    const aIsTeacher = a.role === 'TEACHER' ? 0 : 1;
    const bIsTeacher = b.role === 'TEACHER' ? 0 : 1;
    if (aIsTeacher !== bIsTeacher) return aIsTeacher - bIsTeacher;

    const nameCompare = (a.fullName || '\uffff').localeCompare(b.fullName || '\uffff', 'vi');
    if (nameCompare !== 0) return nameCompare;

    return String(a.key).localeCompare(String(b.key));
  });

  return result;
}
