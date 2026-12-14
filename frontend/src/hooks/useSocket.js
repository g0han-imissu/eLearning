import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import useAuthStore from '../stores/authStore';

export default function useSocket({
  sessionId,
  micOn = true,
  camOn = true,
  onRoomParticipants,
  onRoomJoined,
  onRoomLeft,
  onMediaState,
  onQuizLaunched,
  onQuizResult,
  onQuizEnded,
  onQuizGraded,
  onQuizError,
}) {
  const socketRef = useRef(null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const mediaRef = useRef({ micOn, camOn });
  const cbRef = useRef({});

  // Keep callbacks and media state in refs so handlers always use latest version without reconnecting socket
  useEffect(() => {
    mediaRef.current = { micOn, camOn };
    cbRef.current = {
      onRoomParticipants,
      onRoomJoined,
      onRoomLeft,
      onMediaState,
      onQuizLaunched,
      onQuizResult,
      onQuizEnded,
      onQuizGraded,
      onQuizError,
    };
  });

  useEffect(() => {
    if (!sessionId || !accessToken) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', {
      auth: { token: accessToken },
    });
    socketRef.current = socket;

    const joinRoom = () => {
      socket.emit('join-room', {
        sessionId,
        micOn: mediaRef.current.micOn,
        camOn: mediaRef.current.camOn,
      });
    };

    // Tự động join lại khi kết nối lần đầu hoặc reconnect
    socket.on('connect', joinRoom);
    if (socket.connected) joinRoom();

    socket.on('room:participants', (data) => cbRef.current.onRoomParticipants?.(data));
    socket.on('room:joined', (data) => cbRef.current.onRoomJoined?.(data));
    socket.on('room:left', (data) => cbRef.current.onRoomLeft?.(data));
    socket.on('room:media-state', (data) => cbRef.current.onMediaState?.(data));
    socket.on('quiz:launched', (data) => cbRef.current.onQuizLaunched?.(data));
    socket.on('quiz:result', (data) => cbRef.current.onQuizResult?.(data));
    socket.on('quiz:ended', () => cbRef.current.onQuizEnded?.());
    socket.on('quiz:graded', (data) => cbRef.current.onQuizGraded?.(data));
    socket.on('quiz:error', (data) => cbRef.current.onQuizError?.(data));

    return () => {
      socket.off('connect', joinRoom);
      socket.emit('leave-room');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [sessionId, accessToken]);

  const emitMediaState = useCallback((state) => {
    socketRef.current?.emit('media:state', state);
  }, []);

  const launchQuiz = useCallback((quiz) => socketRef.current?.emit('quiz:launch', { sessionId, quiz }), [sessionId]);
  // Chỉ gửi chỉ số đáp án đã chọn — server tự chấm
  const submitQuiz = useCallback((selections) => socketRef.current?.emit('quiz:submit', { sessionId, selections }), [sessionId]);
  const endQuiz = useCallback(() => socketRef.current?.emit('quiz:end', { sessionId }), [sessionId]);

  return { launchQuiz, submitQuiz, endQuiz, emitMediaState };
}
