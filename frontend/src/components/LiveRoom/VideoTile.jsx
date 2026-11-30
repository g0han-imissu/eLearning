import { useEffect, useRef } from 'react';
import { MicOff, User } from 'lucide-react';

const ROLE_LABELS = {
  TEACHER: 'Giảng viên',
  STUDENT: 'Học sinh',
  ORG_ADMIN: 'Quản trị viên',
};

export default function VideoTile({
  user,
  videoTrack,
  isLocal = false,
  isVideoOn = true,
  isMicOn = true,
  name,
  role,
  avatarUrl,
  label,
  highlight = false,
}) {
  const containerRef = useRef(null);
  const rawTrack = isLocal ? videoTrack : user?.videoTrack;
  const hasVideo = isLocal ? Boolean(rawTrack && isVideoOn) : Boolean(rawTrack);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !rawTrack || !hasVideo) return;
    rawTrack.play(el);
    return () => {
      try {
        rawTrack.stop();
      } catch {
        // Ignore stop error if track was already closed
      }
    };
  }, [rawTrack, hasVideo]);

  useEffect(() => {
    const audioTrack = !isLocal ? user?.audioTrack : null;
    if (!audioTrack) return;
    try {
      audioTrack.play();
    } catch {
      // Ignore autoplay restriction errors
    }
    return () => {
      try {
        audioTrack.stop();
      } catch {
        // Ignore stop error
      }
    };
  }, [user?.audioTrack, isLocal]);

  const resolvedName = name || label || (isLocal ? 'Bạn' : 'Đang tải thông tin...');
  const displayName = isLocal && name && !name.includes('(Bạn)') ? `${name} (Bạn)` : resolvedName;
  const roleBadge = role ? ROLE_LABELS[role] : null;
  const isTeacher = role === 'TEACHER';

  return (
    <div
      className={`relative bg-slate-900/80 rounded-2xl overflow-hidden aspect-video shadow-lg shadow-black/30 ${
        highlight ? 'ring-2 ring-indigo-500/70' : 'ring-1 ring-white/10'
      }`}
    >
      <div ref={containerRef} className="w-full h-full" />

      {/* Placeholder khi chưa có camera hoặc đã tắt camera */}
      {!hasVideo && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-900 to-slate-950">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={resolvedName}
              className="w-14 h-14 rounded-full object-cover ring-2 ring-white/15"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500/40 to-violet-600/40 ring-1 ring-white/10 flex items-center justify-center">
              <User size={20} className="text-slate-300" />
            </div>
          )}
          <p className="text-[11px] text-slate-400">Chưa bật camera</p>
        </div>
      )}

      {/* Trạng thái tắt mic */}
      {isMicOn === false && (
        <div
          title="Mic đang tắt"
          className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-red-500/85 backdrop-blur-sm flex items-center justify-center text-white shadow"
        >
          <MicOff size={13} />
        </div>
      )}

      {/* Tên thực tế và vai trò người tham gia */}
      <div className="absolute bottom-2 left-2 right-2 flex items-center gap-1.5 pointer-events-none">
        <div className="bg-black/65 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-lg flex items-center gap-1.5 max-w-full truncate">
          <span className="truncate">{displayName}</span>
          {roleBadge && (
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex-shrink-0 ${
                isTeacher
                  ? 'bg-indigo-500/40 text-indigo-200 ring-1 ring-indigo-400/40'
                  : 'bg-white/15 text-slate-200'
              }`}
            >
              {roleBadge}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
