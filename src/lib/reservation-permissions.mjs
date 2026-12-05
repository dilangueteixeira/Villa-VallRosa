export function canRequestReservationUpdate(role, action, nextStatus) {
  if (role === "admin") return true;
  if (role !== "staff" || action === "reschedule") return false;
  return ["confirmed", "rejected", "cancelled"].includes(nextStatus);
}
