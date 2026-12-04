import { StudentRecord } from '../types';

export function toTimestampMs(val: unknown, fallbackDateStr?: string): number {
  if (val && typeof val === 'object') {
    const maybeTs = val as { toMillis?: () => number; seconds?: number };
    if (typeof maybeTs.toMillis === 'function') {
      const ms = maybeTs.toMillis();
      if (Number.isFinite(ms)) return ms;
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000;
    }
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  if (fallbackDateStr && fallbackDateStr.trim()) {
    // Support YYYY-MM-DD or DD/MM/YYYY
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(fallbackDateStr.trim());
    if (isoMatch) {
      const ms = Date.parse(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T12:00:00`);
      if (!Number.isNaN(ms)) return ms;
    }
    const frMatch = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(fallbackDateStr.trim());
    if (frMatch) {
      const ms = Date.parse(`${frMatch[3]}-${frMatch[2]}-${frMatch[1]}T12:00:00`);
      if (!Number.isNaN(ms)) return ms;
    }
    const parsed = Date.parse(fallbackDateStr);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

export function formatActivityDate(val: unknown, fallbackDateStr?: string): string {
  if (fallbackDateStr && /^\d{4}-\d{2}-\d{2}$/.test(fallbackDateStr.trim())) {
    const [y, m, d] = fallbackDateStr.trim().split('-');
    return `${d}/${m}/${y}`;
  }
  const ms = toTimestampMs(val, fallbackDateStr);
  if (ms > 0) {
    return new Date(ms).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return fallbackDateStr || 'Date inconnue';
}

export function formatActivityDateTime(val: unknown, fallbackDateStr?: string): string {
  const ms = toTimestampMs(val, fallbackDateStr);
  if (ms > 0) {
    const d = new Date(ms);
    const datePart = d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = d.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart} • ${timePart}`;
  }
  return fallbackDateStr || 'Date inconnue';
}

export function matchesStudentRecord(
  record: { studentId?: string; studentUid?: string },
  student: StudentRecord
): boolean {
  if (record.studentId && record.studentId === student.id) return true;
  if (student.uid) {
    if (record.studentUid && record.studentUid === student.uid) return true;
    if (record.studentId && record.studentId === student.uid) return true;
  }
  return false;
}
