import { useEffect } from 'react';
import { API_BASE_URL } from '../constants';
import { useUser } from '../context/UserContext';
import { sanitizeBioHtml } from '../utils/sanitizeBio';

async function load(endpoint: string): Promise<any> {
  try {
    const response = await fetch(API_BASE_URL + endpoint, { headers: { Accept: 'application/json' } });
    const result = await response.json();
    return response.ok && result.key === 'success' ? result.data : undefined;
  } catch {
    return undefined;
  }
}

const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);

/** Loads the Dr Hope sections from the live API and feeds them to the shared windows. */
export function usePublicContent(trigger: string = '') {
  const { updateDrhopeData } = useUser();
  useEffect(() => {
    let active = true;
    (async () => {
      const [about, media, press, album, letters, folders, exercises] = await Promise.all([
        load('/api/drhope/about'), load('/api/drhope/media'), load('/api/drhope/press'),
        load('/api/drhope/moments-album'), load('/api/drhope/hope-messages'),
        load('/api/drhope/workshop-media'), load('/api/drhope/exercises-content'),
      ]);
      if (!active) return;
      const patch: Record<string, unknown> = {};
      const bioHtml = sanitizeBioHtml(about?.html || '');
      if (bioHtml) patch.bioHtml = bioHtml;

      const videos = list(media).filter(item => item.type === 'video' && item.video_url)
        .map(item => ({ id: String(item.id), title: item.title || '', url: item.video_url as string, type: 'video' as const }));
      if (videos.length) patch.videos = videos;

      const photos = [
        ...list(media).filter(item => item.type === 'image' && item.image_url).map(item => item.image_url as string),
        ...list(album).filter(entry => entry.content_type === 'image' && entry.value).map(entry => entry.value as string),
      ];
      if (photos.length) patch.photos = photos;

      if (Array.isArray(press)) patch.press = press.map(item => ({
        id: String(item.id), title: item.title || '', image: item.image_url || undefined,
        url: item.link_url || item.video_url || item.image_url || undefined,
      }));

      if (Array.isArray(letters)) patch.letters = letters
        .filter(entry => entry.content_type === 'text' && String(entry.value || '').trim())
        .map(entry => ({ id: String(entry.id), title: '', description: entry.value as string, date: entry.created_at?.slice(0, 10) }));

      if (Array.isArray(folders)) patch.workshopMedia = folders.map(folder => ({
        id: String(folder.id), title: folder.name || '',
        videos: list(folder.items).filter(i => i.content_type === 'video' && i.value)
          .map((i, n) => ({ id: String(i.id ?? n), title: i.title || `فيديو ${n + 1}`, url: i.value as string })),
        photos: list(folder.items).filter(i => i.content_type === 'image' && i.value).map(i => i.value as string),
      }));

      if (Array.isArray(exercises)) {
        const labels: Record<string, string> = { text: 'تمارين مكتوبة', video: 'فيديوهات', image: 'صور', file: 'ملفات', link: 'روابط' };
        patch.resources = Object.keys(labels).map(type => {
          const entries = exercises.filter(entry => entry.content_type === type && entry.value);
          return { id: type, title: labels[type], blocks: entries.map(entry => type === 'text'
            ? { type: 'text' as const, title: entry.title || undefined, text: entry.value as string }
            : { type: type as 'video' | 'image' | 'file' | 'link', title: entry.title || undefined, url: entry.value as string }) };
        }).filter(resource => resource.blocks.length > 0);
      }
      if (Object.keys(patch).length) updateDrhopeData(patch);
    })();
    return () => { active = false; };
  }, [trigger]);
}
