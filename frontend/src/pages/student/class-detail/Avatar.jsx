export default function Avatar({ u, size = 'w-10 h-10' }) {
  return (
    <div className={`${size} rounded-full bg-indigo-500/15 flex items-center justify-center overflow-hidden flex-shrink-0`}>
      {u.avatarUrl ? <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-indigo-300">{u.fullName?.[0]}</span>}
    </div>
  );
}
