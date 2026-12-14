import { useEffect, useState } from 'react';
import { getClassStudents } from '../../api/teacher.api';
import Modal from '../ui/Modal';
import Badge from '../ui/Badge';

const enrollStatusVariant = { PENDING: 'yellow', ENROLLED: 'blue', IN_PROGRESS: 'green', COMPLETED: 'purple', DROPPED: 'red' };
const enrollStatusLabel = { PENDING: 'Chờ duyệt', ENROLLED: 'Đã ghi danh', IN_PROGRESS: 'Đang học', COMPLETED: 'Hoàn thành', DROPPED: 'Đã xoá' };

// Danh sách học viên của 1 lớp (tiến độ, điểm TB, trạng thái)
export default function ClassStudentsModal({ classItem, onClose }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    getClassStudents(classItem.id)
      .then(r => setData(r.data))
      .catch(() => setData({ enrollments: [] }));
  }, [classItem.id]);

  return (
    <Modal title={`Học viên — ${classItem.title}`} onClose={onClose}>
      {!data ? (
        <p className="text-sm text-slate-500 py-6 text-center">Đang tải...</p>
      ) : !data.enrollments?.length ? (
        <p className="text-sm text-slate-500 py-8 text-center">Chưa có học viên nào.</p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {data.enrollments.map(e => (
            <div key={e.id || e.student?.id} className="flex items-center justify-between bg-white/5 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500/15 flex items-center justify-center text-xs font-bold text-indigo-300">
                  {e.student?.fullName?.[0]}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{e.student?.fullName}</p>
                  <p className="text-xs text-slate-500">{e.student?.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-xs text-slate-400">{Number(e.progress ?? 0).toFixed(0)}% • {Number(e.avgScore ?? 0).toFixed(1)}đ</p>
                <Badge variant={enrollStatusVariant[e.status]}>{enrollStatusLabel[e.status]}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
