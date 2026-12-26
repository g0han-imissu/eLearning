// Logic thuần tính trạng thái học của 1 sinh viên trong lớp (không DB) — dễ unit test.
// Mọi nơi ghi enrollment.progress đều đi qua đây để thẻ lớp, trang học và dashboard luôn khớp nhau.
export const progressState = ({ total, done, enrollment, now = new Date() }) => {
  const progress = total > 0 ? Math.round((done / total) * 10000) / 100 : 0;
  if (progress >= 100) {
    return { progress, status: "COMPLETED", completedAt: enrollment.completedAt ?? now };
  }
  // Đã từng học thì không quay về ENROLLED khi tiến độ xuống 0
  const status = progress > 0 || enrollment.status === "COMPLETED" ? "IN_PROGRESS" : enrollment.status;
  return { progress, status, completedAt: null };
};

// Tiến độ chỉ phải học lại khi file bài học thật sự đổi, không phải khi sửa tên hay thứ tự
export const isMediaChanged = (type, current, payload) => {
  if (type === "VIDEO") return payload.videoUrl !== undefined && payload.videoUrl !== current?.video?.videoUrl;
  if (type === "DOCUMENT") return payload.fileUrl !== undefined && payload.fileUrl !== current?.document?.fileUrl;
  return false;
};
