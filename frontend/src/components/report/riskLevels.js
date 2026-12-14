import { ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';

// Màu trạng thái cố định (good / warning / critical) — luôn đi kèm icon + nhãn, không dùng màu một mình
export const RISK = {
  LOW: { label: 'Thấp', color: '#0aac23', icon: ShieldCheck, badge: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/25' },
  MEDIUM: { label: 'Trung bình', color: '#fbb315', icon: AlertTriangle, badge: 'bg-amber-500/15 text-amber-200 ring-amber-500/25' },
  HIGH: { label: 'Cao', color: '#dc3c3d', icon: AlertOctagon, badge: 'bg-red-500/15 text-red-300 ring-red-500/25' },
};
