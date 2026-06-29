import { Timestamp } from 'firebase/firestore';

export const formatTimeAgo = (dateValue: any, t?: (key: string) => string): string => {
  if (!dateValue) return '';
  let timeInMs: number;
  
  if (dateValue && typeof dateValue === 'object' && 'seconds' in dateValue) {
    timeInMs = dateValue.seconds * 1000 + (dateValue.nanoseconds || 0) / 1000000;
  } else if (dateValue instanceof Timestamp || typeof dateValue?.toDate === 'function') {
    timeInMs = dateValue.toDate().getTime();
  } else if (typeof dateValue === 'string' || typeof dateValue === 'number') {
    timeInMs = new Date(dateValue).getTime();
  } else if (dateValue instanceof Date) {
    timeInMs = dateValue.getTime();
  } else {
    return '';
  }
  
  if (isNaN(timeInMs)) return '';

  const diff = Date.now() - timeInMs;
  const mins = Math.floor(diff / 60000);
  
  const trans = t || ((s: string) => s);

  if (mins < 1) return trans('Just now');
  if (mins < 60) return `${mins} ${trans('min ago')}`;
  
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ${trans('hours ago')}`;
  
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} ${trans('days ago')}`;
  
  const dateObj = new Date(timeInMs);
  return dateObj.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};
