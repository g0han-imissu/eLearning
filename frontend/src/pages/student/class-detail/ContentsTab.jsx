import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PlayCircle, FileText, HelpCircle, BookOpen, CheckCircle2, Circle, ChevronDown, ChevronRight,
} from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import { Button } from '../../../components/ui/FormField';
import { fmtDuration } from './format';

/* ================= Bài học ================= */
export default function ContentsTab({ classId, onProgressChange }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [openModules, setOpenModules] = useState({});

  const load = useCallback(() => {
    studentApi.getClassContents(classId).then((r) => {
      setData(r.data);
      const open = {};
      r.data.lectures.forEach((l) => l.modules.forEach((m) => { open[m.id] = true; }));
      setOpenModules(open);
    });
  }, [classId]);
  useEffect(() => { load(); }, [load]);

  const toggleComplete = async (contentId, current) => {
    await studentApi.saveContentProgress(classId, contentId, { completed: !current });
    load();
    onProgressChange?.();
  };

  if (!data) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;
  if (data.lectures.length === 0) return <p className="text-center py-10 text-slate-500">Chưa có bài học nào được công bố</p>;

  const icons = { VIDEO: PlayCircle, DOCUMENT: FileText, QUIZ: HelpCircle };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => navigate(`/student/lecture/${classId}`)}><BookOpen size={14} /> Mở trình học đầy đủ</Button>
      </div>
      {data.lectures.map((lecture) => (
        <div key={lecture.id} className="glass overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10">
            <p className="font-semibold text-white text-sm">{lecture.title}</p>
            {lecture.description && <p className="text-xs text-slate-500 mt-0.5">{lecture.description}</p>}
          </div>
          {lecture.modules.map((mod) => (
            <div key={mod.id}>
              <button
                onClick={() => setOpenModules((o) => ({ ...o, [mod.id]: !o[mod.id] }))}
                className="w-full flex items-center gap-2 px-5 py-3 text-left hover:bg-white/5 transition-colors"
              >
                {openModules[mod.id] ? <ChevronDown size={15} className="text-slate-500" /> : <ChevronRight size={15} className="text-slate-500" />}
                <span className="text-sm font-medium text-slate-200">{mod.title}</span>
                <span className="text-xs text-slate-500 ml-auto">{mod.contents.length} nội dung</span>
              </button>
              {openModules[mod.id] && mod.contents.map((c) => {
                const Icon = icons[c.type] || FileText;
                const prog = data.progress[c.id];
                return (
                  <div key={c.id} className="flex items-center gap-3 pl-12 pr-5 py-2.5 border-t border-white/5 hover:bg-white/[0.03]">
                    <button onClick={() => toggleComplete(c.id, prog?.completed)} title={prog?.completed ? 'Bỏ đánh dấu' : 'Đánh dấu hoàn thành'}>
                      {prog?.completed
                        ? <CheckCircle2 size={17} className="text-emerald-300" />
                        : <Circle size={17} className="text-slate-600 hover:text-slate-400" />}
                    </button>
                    <Icon size={15} className={c.type === 'QUIZ' ? 'text-amber-300' : c.type === 'VIDEO' ? 'text-indigo-300' : 'text-blue-300'} />
                    <button onClick={() => navigate(`/student/lecture/${classId}`)} className="text-sm text-slate-200 hover:text-white text-left flex-1 truncate">
                      {c.title}
                    </button>
                    <span className="text-xs text-slate-500">
                      {c.type === 'VIDEO' && (prog?.lastPositionSec > 0 && !prog?.completed
                        ? `tiếp tục từ ${fmtDuration(prog.lastPositionSec)}`
                        : fmtDuration(c.video?.durationSecond))}
                      {c.type === 'QUIZ' && `${c.quiz?._count?.questions ?? 0} câu`}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
