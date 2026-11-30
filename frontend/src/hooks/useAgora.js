import { useEffect, useRef, useState, useCallback } from 'react';
import AgoraRTC from 'agora-rtc-sdk-ng';

export default function useAgora({ appId, token, channel, uid, enabled }) {
  const clientRef = useRef(null);
  const tracksRef = useRef({ audio: null, video: null });
  const [localTracks, setLocalTracks] = useState({ audio: null, video: null });
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled || !appId || !token || !channel || uid == null) return;

    const client = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
    clientRef.current = client;
    let cancelled = false;

    const upsertRemoteUser = (user) => {
      setRemoteUsers((prev) => {
        const snapshot = {
          uid: user.uid,
          videoTrack: user.videoTrack || null,
          audioTrack: user.audioTrack || null,
        };
        const exists = prev.some((u) => u.uid === user.uid);
        return exists
          ? prev.map((u) => (u.uid === user.uid ? snapshot : u))
          : [...prev, snapshot];
      });
    };

    const handleUserJoined = (user) => {
      if (cancelled) return;
      upsertRemoteUser(user);
    };

    const handleUserPublished = async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        if (cancelled) return;
        upsertRemoteUser(user);
      } catch (err) {
        if (!cancelled) console.warn('Agora subscribe error:', err);
      }
    };

    const handleUserUnpublished = (user, mediaType) => {
      if (cancelled) return;
      setRemoteUsers((prev) =>
        prev.map((u) => {
          if (u.uid !== user.uid) return u;
          return {
            ...u,
            videoTrack: mediaType === 'video' ? null : u.videoTrack,
            audioTrack: mediaType === 'audio' ? null : u.audioTrack,
          };
        })
      );
    };

    const handleUserLeft = (user) => {
      if (cancelled) return;
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    };

    client.on('user-joined', handleUserJoined);
    client.on('user-published', handleUserPublished);
    client.on('user-unpublished', handleUserUnpublished);
    client.on('user-left', handleUserLeft);

    const join = async () => {
      try {
        setError(null);
        await client.join(appId, channel, token, uid);
        if (cancelled) return;

        let audioTrack = null;
        let videoTrack = null;

        try {
          [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks();
        } catch {
          const [audioRes, videoRes] = await Promise.allSettled([
            AgoraRTC.createMicrophoneAudioTrack(),
            AgoraRTC.createCameraVideoTrack(),
          ]);
          if (audioRes.status === 'fulfilled') audioTrack = audioRes.value;
          if (videoRes.status === 'fulfilled') videoTrack = videoRes.value;

          if (!audioTrack && !videoTrack) {
            const firstErr = videoRes.reason?.message || audioRes.reason?.message || 'Không thể truy cập camera/mic';
            if (!cancelled) setError(firstErr);
          }
        }

        if (cancelled) {
          audioTrack?.close();
          videoTrack?.close();
          return;
        }

        const tracks = [audioTrack, videoTrack].filter(Boolean);
        tracksRef.current = { audio: audioTrack, video: videoTrack };
        if (tracks.length > 0) {
          await client.publish(tracks);
        }
        if (cancelled) {
          audioTrack?.close();
          videoTrack?.close();
          return;
        }

        setLocalTracks({ audio: audioTrack, video: videoTrack });
        setMicOn(Boolean(audioTrack));
        setCamOn(Boolean(videoTrack));
        setJoined(true);
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    };

    join();

    return () => {
      cancelled = true;
      client.off('user-joined', handleUserJoined);
      client.off('user-published', handleUserPublished);
      client.off('user-unpublished', handleUserUnpublished);
      client.off('user-left', handleUserLeft);
      tracksRef.current.audio?.close();
      tracksRef.current.video?.close();
      tracksRef.current = { audio: null, video: null };
      clientRef.current = null;
      client.leave().catch(() => {});
      setLocalTracks({ audio: null, video: null });
      setRemoteUsers([]);
      setJoined(false);
    };
  }, [enabled, appId, token, channel, uid]);

  const toggleMic = useCallback(async () => {
    const track = tracksRef.current.audio;
    if (track) {
      const next = !track.enabled;
      await track.setEnabled(next);
      setMicOn(next);
      return next;
    }
    if (clientRef.current && joined) {
      try {
        const newAudio = await AgoraRTC.createMicrophoneAudioTrack();
        await clientRef.current.publish([newAudio]);
        tracksRef.current.audio = newAudio;
        setLocalTracks((prev) => ({ ...prev, audio: newAudio }));
        setMicOn(true);
        return true;
      } catch (e) {
        setError(e.message);
      }
    }
    return false;
  }, [joined]);

  const toggleCamera = useCallback(async () => {
    const track = tracksRef.current.video;
    if (track) {
      const next = !track.enabled;
      await track.setEnabled(next);
      setCamOn(next);
      return next;
    }
    if (clientRef.current && joined) {
      try {
        const newVideo = await AgoraRTC.createCameraVideoTrack();
        await clientRef.current.publish([newVideo]);
        tracksRef.current.video = newVideo;
        setLocalTracks((prev) => ({ ...prev, video: newVideo }));
        setCamOn(true);
        return true;
      } catch (e) {
        setError(e.message);
      }
    }
    return false;
  }, [joined]);

  return { joined, remoteUsers, localTracks, micOn, camOn, toggleMic, toggleCamera, error };
}
