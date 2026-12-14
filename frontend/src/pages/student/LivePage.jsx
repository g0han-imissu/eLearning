import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Video, VideoOff, PhoneOff, AlertCircle, Users, GraduationCap } from 'lucide-react';
import useLiveRoom from '../../hooks/useLiveRoom';
import VideoTile from '../../components/LiveRoom/VideoTile';
import QuizPopup from '../../components/LiveRoom/QuizPopup';
import useAuthStore from '../../stores/authStore';

export default function StudentLivePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizClosed, setQuizClosed] = useState(false);
  const [quizGraded, setQuizGraded] = useState(null);
  const [quizError, setQuizError] = useState(null);

  const handleQuizLaunched = useCallback((quiz) => {
    setActiveQuiz(quiz);
    setQuizClosed(false);
    setQuizGraded(null);
    setQuizError(null);
  }, []);

  const handleQuizEnded = useCallback(() => {
    setActiveQuiz(null);
    setQuizClosed(false);
    setQuizGraded(null);
    setQuizError(null);
  }, []);

  // Điểm do server chấm; kết quả cũng được server lưu vào lịch sử quiz của lớp
  const handleQuizGraded = useCallback((graded) => setQuizGraded(graded), []);
  const handleQuizError = useCallback((err) => setQuizError(err?.message || 'Không nộp được bài'), []);

  const {
    agoraInfo,
    joinError,
    agoraError,
    localTracks,
    localUser,
    remoteParticipants,
    micOn,
    camOn,
    toggleMic,
    toggleCamera,
    submitQuiz,
  } = useLiveRoom({
    sessionId,
    user,
    onQuizLaunched: handleQuizLaunched,
    onQuizEnded: handleQuizEnded,
    onQuizGraded: handleQuizGraded,
    onQuizError: handleQuizError,
  });

  // Định danh giảng viên theo role / teacherId — tuyệt đối không dùng remoteUsers[0]
  const teacherParticipant = remoteParticipants.find(
    (p) => p.role === 'TEACHER' || (agoraInfo?.teacherId && p.userId === agoraInfo.teacherId)
  );
  const otherParticipants = remoteParticipants.filter((p) => p.key !== teacherParticipant?.key);

  const handleSubmitQuiz = (selections) => {
    submitQuiz(selections);
  };

  if (joinError) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100vh-8.5rem)] gap-4 text-center px-4">
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 ring-1 ring-red-500/30 flex items-center justify-center text-red-300">
          <AlertCircle size={22} />
        </div>
        <p className="text-sm text-red-200 max-w-md">{joinError}</p>
        <button
          onClick={() => navigate('/student')}
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-white font-medium transition-colors"
        >
          Quay lại danh sách lớp
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-8.5rem)] lg:h-[calc(100vh-7rem)]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-2 bg-red-500/15 text-red-300 ring-1 ring-red-500/30 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-400" />
            </span>
            Live
          </span>
          <h1 className="text-base font-bold text-white tracking-tight">Lớp học trực tuyến</h1>
        </div>
        <span className="inline-flex items-center gap-1.5 bg-white/5 ring-1 ring-white/10 rounded-full px-3 py-1.5 text-xs font-medium text-slate-300">
          <Users size={13} className="text-indigo-300" />
          {remoteParticipants.length + (agoraInfo ? 1 : 0)} người trong phòng
        </span>
      </div>

      {agoraError && (
        <div className="flex items-center gap-2 bg-red-500/10 ring-1 ring-red-500/30 rounded-xl px-4 py-2.5 text-red-300 text-xs">
          <AlertCircle size={14} className="flex-shrink-0" />
          Camera/Mic: {agoraError}
        </div>
      )}

      {/* Video grid — chỉ giảng viên thực sự mới chiếm khung lớn */}
      <div className="flex-1 overflow-y-auto grid grid-cols-2 lg:grid-cols-3 gap-3 content-start">
        {teacherParticipant ? (
          <div className="col-span-2">
            <VideoTile
              key={teacherParticipant.key}
              user={teacherParticipant.agoraUser}
              name={teacherParticipant.fullName}
              role={teacherParticipant.role || 'TEACHER'}
              avatarUrl={teacherParticipant.avatarUrl}
              isMicOn={teacherParticipant.isMicOn}
              highlight
            />
          </div>
        ) : (
          agoraInfo && (
            <div className="col-span-2 aspect-video rounded-2xl bg-slate-900/70 ring-1 ring-white/10 flex flex-col items-center justify-center gap-2 text-center p-4">
              <div className="w-12 h-12 rounded-full bg-indigo-500/15 ring-1 ring-indigo-500/30 flex items-center justify-center text-indigo-300">
                <GraduationCap size={22} />
              </div>
              <p className="text-sm font-medium text-slate-200">Đang chờ giảng viên tham gia...</p>
              <p className="text-xs text-slate-500">Camera của giảng viên sẽ hiển thị tại đây khi giảng viên vào phòng.</p>
            </div>
          )
        )}

        {agoraInfo && (
          <VideoTile
            isLocal
            videoTrack={localTracks.video}
            isVideoOn={camOn}
            isMicOn={micOn}
            name={localUser.fullName}
            role={localUser.role || 'STUDENT'}
            avatarUrl={localUser.avatarUrl}
          />
        )}

        {otherParticipants.map((p) => (
          <VideoTile
            key={p.key}
            user={p.agoraUser}
            name={p.fullName}
            role={p.role}
            avatarUrl={p.avatarUrl}
            isMicOn={p.isMicOn}
          />
        ))}
      </div>

      {/* Control bar */}
      <div className="flex items-center justify-center">
        <div className="flex items-center gap-2.5 glass px-4 py-2.5 !rounded-full">
          <button
            onClick={toggleMic}
            title={micOn ? 'Tắt mic' : 'Bật mic'}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
              micOn ? 'bg-white/10 hover:bg-white/20 ring-1 ring-white/10 text-white' : 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/30'
            }`}
          >
            {micOn ? <Mic size={18} /> : <MicOff size={18} />}
          </button>
          <button
            onClick={toggleCamera}
            title={camOn ? 'Tắt camera' : 'Bật camera'}
            className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
              camOn ? 'bg-white/10 hover:bg-white/20 ring-1 ring-white/10 text-white' : 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/30'
            }`}
          >
            {camOn ? <Video size={18} /> : <VideoOff size={18} />}
          </button>
          <button
            onClick={() => navigate('/student')}
            title="Rời phòng"
            className="w-11 h-11 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center text-white shadow-lg shadow-red-500/30 transition-all"
          >
            <PhoneOff size={18} />
          </button>
        </div>
      </div>

      {/* Quiz popup xuất hiện khi giảng viên phát */}
      {activeQuiz && !quizClosed && (
        <QuizPopup
          key={activeQuiz.id}
          quiz={activeQuiz}
          onSubmit={handleSubmitQuiz}
          graded={quizGraded}
          error={quizError}
          onClose={() => setQuizClosed(true)}
        />
      )}
    </div>
  );
}
