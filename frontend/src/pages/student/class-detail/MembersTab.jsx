import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import { createConversation } from '../../../api/chat.api';
import { Button } from '../../../components/ui/FormField';
import Avatar from './Avatar';

/* ================= Thành viên ================= */
export default function MembersTab({ classId }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  useEffect(() => { studentApi.getClassMembers(classId).then((r) => setData(r.data)); }, [classId]);

  const startChat = async (userId) => {
    const r = await createConversation(userId, classId);
    navigate('/student/messages', { state: { conversationId: r.data.id } });
  };

  if (!data) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;

  return (
    <div className="space-y-5">
      <div className="glass p-5 flex items-center gap-4">
        <Avatar u={data.teacher} size="w-14 h-14" />
        <div className="flex-1">
          <p className="font-semibold text-white">{data.teacher.fullName}</p>
          <p className="text-xs text-indigo-300">Giảng viên{data.teacher.specialization ? ` · ${data.teacher.specialization}` : ''}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => startChat(data.teacher.id)}><MessageCircle size={14} /> Nhắn tin</Button>
      </div>

      <div className="glass p-5">
        <h3 className="font-semibold text-white text-sm mb-4">Học viên ({data.students.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.students.map((s) => (
            <div key={s.id} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
              <Avatar u={s} size="w-9 h-9" />
              <p className="text-sm text-slate-200 truncate flex-1">{s.fullName}</p>
              <button onClick={() => startChat(s.id)} className="p-1.5 text-slate-500 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors" title="Nhắn tin">
                <MessageCircle size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
