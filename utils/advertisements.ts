export interface Advertisement {
  id: number;
  type: string;
  title: string;
  sub_title: string;
  badge_type: string;
  badge_value: string;
  button_text: string;
  button_target_type: string;
  button_target: string;
  sort_order: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
}

export function parseAdvertisements(payload: unknown): Advertisement[] {
  if (!payload || typeof payload !== 'object' || 'key' in payload || !('data' in payload) || !Array.isArray(payload.data)) {
    throw new Error('Invalid advertisements response');
  }
  const strings = ['type', 'title', 'sub_title', 'badge_type', 'badge_value', 'button_text', 'button_target_type', 'button_target'];
  const validDate = (v: unknown) => v === null || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v);
  if (!payload.data.every(item => item && typeof item === 'object' && Number.isSafeInteger(item.id)
    && strings.every(key => typeof item[key] === 'string') && typeof item.is_active === 'boolean'
    && Number.isFinite(item.sort_order) && validDate(item.start_date) && validDate(item.end_date))) {
    throw new Error('Invalid advertisement fields');
  }
  return payload.data;
}

export function advertisementDestination(ad: Advertisement): string | number | null {
  if (ad.button_target_type === 'workshop') {
    const id = Number(ad.button_target);
    return /^\d+$/.test(ad.button_target) && Number.isSafeInteger(id) && id > 0 ? id : null;
  }
  if (ad.button_target_type !== 'internal_page') return null;
  const path = ad.button_target;
  // Only root-relative, same-origin navigation; never execute backend-supplied URLs.
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u0020\u007f]/.test(path)) return null;
  return path;
}
