import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { joinSession, getSessionParticipants } from '../api/live.api';
import useAgora from './useAgora';
import useSocket from './useSocket';
import { buildParticipantMaps, mergeRemoteParticipants } from '../utils/liveParticipants';

export default function useLiveRoom({
  sessionId,
  user,
  onQuizLaunched,
  onQuizResult,
  onQuizEnded,
  onQuizGraded,
  onQuizError,
}) {
  const [joinState, setJoinState] = useState({ requestedId: null, data: null, error: null });
  const [directoryState, setDirectoryState] = useState({ sessionId: null, list: [] });
  const [socketState, setSocketState] = useState({ sessionId: null, map: {} });
  const fetchedMissingUidsRef = useRef(new Set());

  const agoraInfo = joinState.requestedId === sessionId ? joinState.data : null;
  const joinError = joinState.requestedId === sessionId ? joinState.error : null;
  const realSessionId = agoraInfo?.sessionId || null;
  const directory = useMemo(
    () => (directoryState.sessionId === realSessionId ? directoryState.list : []),
    [directoryState, realSessionId]
  );
  const socketParticipants = useMemo(
    () => (socketState.sessionId === realSessionId ? socketState.map : {}),
    [socketState, realSessionId]
  );

  useEffect(() => {
    let cancelled = false;
    fetchedMissingUidsRef.current = new Set();

    joinSession(sessionId)
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        setJoinState({ requestedId: sessionId, data, error: null });
        setDirectoryState({ sessionId: data.sessionId, list: data.participants || [] });
        setSocketState({ sessionId: data.sessionId, map: {} });
      })
      .catch((err) => {
        if (cancelled) return;
        setJoinState({
          requestedId: sessionId,
          data: null,
          error: err.response?.data?.message || 'Không thể tham gia phòng học trực tuyến',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const {
    joined,
    remoteUsers,
    localTracks,
    micOn,
    camOn,
    toggleMic: agoraToggleMic,
    toggleCamera: agoraToggleCamera,
    error: agoraError,
  } = useAgora({
    appId: agoraInfo?.appId,
    token: agoraInfo?.token,
    channel: agoraInfo?.channelName,
    uid: agoraInfo?.uid,
    enabled: Boolean(agoraInfo),
  });

  const handleRoomParticipants = useCallback(
    (payload) => {
      const list = Array.isArray(payload) ? payload : (payload?.participants || []);
      const map = {};
      for (const p of list) {
        if (p?.userId) map[p.userId] = p;
      }
      setSocketState({ sessionId: realSessionId, map });
    },
    [realSessionId]
  );

  const handleRoomJoined = useCallback(
    (participant) => {
      if (!participant?.userId) return;
      setSocketState((prev) => {
        const prevMap = prev.sessionId === realSessionId ? prev.map : {};
        return {
          sessionId: realSessionId,
          map: {
            ...prevMap,
            [participant.userId]: participant,
          },
        };
      });
    },
    [realSessionId]
  );

  const handleRoomLeft = useCallback(
    ({ userId }) => {
      if (!userId) return;
      setSocketState((prev) => {
        if (prev.sessionId !== realSessionId || !(userId in prev.map)) return prev;
        const nextMap = { ...prev.map };
        delete nextMap[userId];
        return { sessionId: realSessionId, map: nextMap };
      });
    },
    [realSessionId]
  );

  const handleMediaState = useCallback(
    ({ userId, micOn: nextMic, camOn: nextCam }) => {
      if (!userId) return;
      setSocketState((prev) => {
        if (prev.sessionId !== realSessionId) return prev;
        const existing = prev.map[userId];
        if (!existing) return prev;
        return {
          sessionId: realSessionId,
          map: {
            ...prev.map,
            [userId]: {
              ...existing,
              ...(typeof nextMic === 'boolean' && { micOn: nextMic }),
              ...(typeof nextCam === 'boolean' && { camOn: nextCam }),
            },
          },
        };
      });
    },
    [realSessionId]
  );

  const { launchQuiz, submitQuiz, endQuiz, emitMediaState } = useSocket({
    sessionId: realSessionId,
    micOn,
    camOn,
    onRoomParticipants: handleRoomParticipants,
    onRoomJoined: handleRoomJoined,
    onRoomLeft: handleRoomLeft,
    onMediaState: handleMediaState,
    onQuizLaunched,
    onQuizResult,
    onQuizEnded,
    onQuizGraded,
    onQuizError,
  });

  // Fallback: nếu thấy Agora UID chưa có trong danh bạ hiện tại thì đồng bộ lại từ backend
  useEffect(() => {
    if (!realSessionId || remoteUsers.length === 0) return;
    const { byUid } = buildParticipantMaps(directory, socketParticipants);
    const unknownUids = remoteUsers
      .map((u) => Number(u.uid))
      .filter((uid) => uid !== Number(agoraInfo?.uid) && !byUid.has(uid) && !fetchedMissingUidsRef.current.has(uid));

    if (unknownUids.length === 0) return;
    unknownUids.forEach((uid) => fetchedMissingUidsRef.current.add(uid));

    getSessionParticipants(realSessionId)
      .then((res) => {
        if (Array.isArray(res.data?.participants)) {
          setDirectoryState({ sessionId: realSessionId, list: res.data.participants });
        }
      })
      .catch(() => {});
  }, [realSessionId, remoteUsers, directory, socketParticipants, agoraInfo?.uid]);

  const toggleMic = useCallback(async () => {
    const next = await agoraToggleMic();
    emitMediaState({ micOn: next });
    return next;
  }, [agoraToggleMic, emitMediaState]);

  const toggleCamera = useCallback(async () => {
    const next = await agoraToggleCamera();
    emitMediaState({ camOn: next });
    return next;
  }, [agoraToggleCamera, emitMediaState]);

  const remoteParticipants = useMemo(
    () =>
      mergeRemoteParticipants({
        remoteUsers,
        directoryList: directory,
        socketParticipantsMap: socketParticipants,
        localUserId: user?.id || agoraInfo?.user?.userId || null,
        localAgoraUid: agoraInfo?.uid ?? null,
        teacherId: agoraInfo?.teacherId ?? null,
      }),
    [remoteUsers, directory, socketParticipants, user?.id, agoraInfo?.user?.userId, agoraInfo?.uid, agoraInfo?.teacherId]
  );

  const localUser = useMemo(
    () => ({
      userId: user?.id || agoraInfo?.user?.userId || null,
      fullName: user?.fullName || agoraInfo?.user?.fullName || 'Bạn',
      avatarUrl: user?.avatarUrl || null,
      role: agoraInfo?.role || null,
    }),
    [user?.id, user?.fullName, user?.avatarUrl, agoraInfo?.user?.userId, agoraInfo?.user?.fullName, agoraInfo?.role]
  );

  return {
    agoraInfo,
    realSessionId,
    joined,
    joinError,
    agoraError,
    localTracks,
    localUser,
    remoteParticipants,
    micOn,
    camOn,
    toggleMic,
    toggleCamera,
    launchQuiz,
    submitQuiz,
    endQuiz,
  };
}
