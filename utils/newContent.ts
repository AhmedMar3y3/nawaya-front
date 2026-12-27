// كشف «المحتوى الجديد» في ورش المشتركة (تسجيلات، ملفات، صوتيات، نصوص).
// يُستعمل في شريط التنبيه بعد الدخول (PublicApp) وفي الملف الشخصي (ProfilePage)، ويتشاركان ذاكرة المتصفح نفسها.
// الكشف يعتمد حاليًا على اسم/رقم العنصر؛ عند توفر «تاريخ الإضافة» من الخادم يُستبدل هنا فقط.

export interface NewContentItem { key: string; name: string; }
export interface NewContentGroup { workshopId: number; title: string; items: NewContentItem[]; }

const PAID_FLAG = 'nawaya_just_paid';

const seenStorageKey = (userId: unknown) => `nawaya_seen_content_${userId ?? 'guest'}`;

export const readSeen = (userId: unknown): Record<string, string[]> => {
    try { return JSON.parse(localStorage.getItem(seenStorageKey(userId)) || '{}') || {}; } catch { return {}; }
};
export const writeSeen = (userId: unknown, data: Record<string, string[]>) => {
    try { localStorage.setItem(seenStorageKey(userId), JSON.stringify(data)); } catch { /* التخزين غير متاح */ }
};

// نتذكّر أن المشتركة عادت للتو من دفع ناجح، فيُعدّ محتوى اشتراكها الجديد «جديدًا» حتى لو كانت أول مرة
export const markJustPaid = () => { try { sessionStorage.setItem(PAID_FLAG, '1'); } catch { /* */ } };
const consumeJustPaid = (): boolean => {
    try { return sessionStorage.getItem(PAID_FLAG) === '1'; } catch { return false; }
};
export const clearJustPaid = () => { try { sessionStorage.removeItem(PAID_FLAG); } catch { /* */ } };

// عناصر ورشة من بيانات الخادم (active_subscriptions[i]) — المفاتيح نفسها التي يستعملها الملف الشخصي
export const itemsOfSubscription = (sub: any): NewContentItem[] => {
    const items: NewContentItem[] = [];
    (Array.isArray(sub?.recordings) ? sub.recordings : []).filter((r: any) => r && r.is_available)
        .forEach((r: any) => items.push({ key: `r:${r.title}`, name: String(r.title || 'تسجيل') }));
    (Array.isArray(sub?.files) ? sub.files : [])
        .forEach((f: any) => f && items.push({ key: `n:${f.title}`, name: String(f.title || 'ملف') }));
    (Array.isArray(sub?.attachments) ? sub.attachments : [])
        .forEach((a: any) => a && items.push({ key: `m:${a.title}`, name: String(a.title || 'ملف') }));
    (Array.isArray(sub?.texts) ? sub.texts : [])
        .forEach((t: any) => t && items.push({ key: `t:${t.id}`, name: String(t.title || 'نص الورشة') }));
    return items;
};

// يحسب الجديد لكل ورشة هي مشتركة فيها فعلًا. لا يكتب في الذاكرة إلا نقطة البداية لأول زيارة.
export const computeNewContent = (profileData: any, userId: unknown): NewContentGroup[] => {
    const subs: any[] = Array.isArray(profileData?.active_subscriptions) ? profileData.active_subscriptions : [];
    if (subs.length === 0) return [];

    const seen = readSeen(userId);
    const firstEver = Object.keys(seen).length === 0;
    const justPaid = consumeJustPaid();
    let baselineChanged = false;
    const groups: NewContentGroup[] = [];

    subs.forEach(sub => {
        if (!sub?.workshop || sub.is_suspended) return; // لا تنبيه عن اشتراك معلّق أو غير فعّال
        const workshopId = Number(sub.workshop.id);
        const key = String(workshopId);
        const items = itemsOfSubscription(sub);
        if (!seen[key]) {
            // أول زيارة لحساب لم نسجّل له شيئًا: نقطة بداية بلا تنبيه، إلا بعد دفع ناجح
            if (firstEver && !justPaid) { seen[key] = items.map(i => i.key); baselineChanged = true; return; }
            if (items.length > 0) groups.push({ workshopId, title: String(sub.workshop.title || ''), items });
            return;
        }
        const fresh = items.filter(i => !seen[key].includes(i.key));
        if (fresh.length > 0) groups.push({ workshopId, title: String(sub.workshop.title || ''), items: fresh });
    });

    if (baselineChanged) writeSeen(userId, seen);
    return groups;
};

// نعدّ محتوى ورشة مشاهَدًا (عند فتح بطاقتها في الملف الشخصي)
export const markWorkshopSeen = (userId: unknown, workshopId: number, keys: string[]) => {
    const seen = readSeen(userId);
    seen[String(workshopId)] = keys;
    writeSeen(userId, seen);
};

// علامة × على الشريط: لا يعود الشريط لهذه العناصر، لكن شارة «جديد» تبقى في الملف الشخصي حتى تُفتح البطاقة
const dismissedStorageKey = (userId: unknown) => `nawaya_banner_dismissed_${userId ?? 'guest'}`;
const readDismissed = (userId: unknown): string[] => {
    try { const v = JSON.parse(localStorage.getItem(dismissedStorageKey(userId)) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};
const itemId = (workshopId: number, key: string) => `${workshopId}|${key}`;

export const dismissBanner = (userId: unknown, groups: NewContentGroup[]) => {
    const all = new Set(readDismissed(userId));
    groups.forEach(g => g.items.forEach(i => all.add(itemId(g.workshopId, i.key))));
    try { localStorage.setItem(dismissedStorageKey(userId), JSON.stringify([...all])); } catch { /* */ }
};

// جديد الشريط = الجديد في الملف الشخصي ناقص ما أنهته بعلامة ×
export const computeBannerGroups = (profileData: any, userId: unknown): NewContentGroup[] => {
    const dismissed = new Set(readDismissed(userId));
    return computeNewContent(profileData, userId)
        .map(g => ({ ...g, items: g.items.filter(i => !dismissed.has(itemId(g.workshopId, i.key))) }))
        .filter(g => g.items.length > 0);
};
