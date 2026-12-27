import { API_BASE_URL } from '../constants';

/**
 * Universal Unified Download Function for Nawaya v3
 * Handles Blobs, URLs, Desktop Save As, Mobile Native Save/Share Sheet, and WhatsApp/In-App WebView downloads.
 */
export const downloadFile = async (source: Blob | string, defaultName: string = 'document.pdf'): Promise<boolean> => {
  try {
    let blob: Blob;
    let fileName = defaultName;

    // 1. Fetch & obtain Blob if passed string URL
    if (typeof source === 'string') {
      if (source.startsWith('data:')) {
        const res = await fetch(source);
        blob = await res.blob();
      } else {
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('auth_token') : null;
        
        let targetUrl = source;
        if (!targetUrl.startsWith('http') && !targetUrl.startsWith('data:')) {
          const leadSlash = targetUrl.startsWith('/') ? '' : '/';
          targetUrl = `${API_BASE_URL}${leadSlash}${targetUrl}`;
        }

        // Add token query parameter fallback if API URL
        const isApiUrl = targetUrl.toLowerCase().includes('/api/') || targetUrl.toLowerCase().includes('nawaya') || targetUrl.toLowerCase().includes('dashboard');
        if (token && isApiUrl && !targetUrl.includes('token=')) {
          const separator = targetUrl.includes('?') ? '&' : '?';
          targetUrl += `${separator}token=${encodeURIComponent(token)}`;
        }

        const headers: Record<string, string> = {};
        if (token && isApiUrl) {
          headers['Authorization'] = `Bearer ${token}`;
          headers['Accept'] = 'application/pdf, application/octet-stream, image/*, */*';
        }

        const dlController = new AbortController();
        const dlTimer = setTimeout(() => dlController.abort(), 90000);
        let response: Response;
        try {
          response = await fetch(targetUrl, { headers, signal: dlController.signal });
        } catch (e: any) {
          if (e && e.name === 'AbortError') {
            throw new Error('انتهت مهلة التحميل. تحققي من الاتصال بالإنترنت ثم حاولي مرة أخرى.');
          }
          throw new Error('تعذر الاتصال بالخادم. تحققي من الإنترنت ثم حاولي مرة أخرى.');
        } finally {
          clearTimeout(dlTimer);
        }

        const contentType = response.headers.get('content-type') || '';

        // CHECK IF BACKEND RETURNED JSON ERROR (e.g. Unauthenticated {"key":"unauthenticated","msg":"غير مصرح بالدخول"})
        if (contentType.includes('application/json') || response.status === 401 || response.status === 403) {
          let errorMsg = 'تعذر التحميل. يرجى تسجيل الدخول والتأكد من اشتراكك.';
          try {
            const json = await response.json();
            if (json.msg) errorMsg = json.msg;
          } catch {}

          if (typeof window !== 'undefined' && (window as any).alert) {
            alert(`⚠️ ${errorMsg}`);
          }
          return false;
        }

        if (!response.ok) {
          throw new Error(`HTTP Error ${response.status}`);
        }

        const contentDisposition = response.headers.get('content-disposition');
        if (contentDisposition) {
          const match = contentDisposition.match(/filename="?([^";\r\n]+)"?/i);
          if (match && match[1]) fileName = match[1];
        }

        blob = await response.blob();
      }
    } else {
      blob = source;
    }

    // Check if blob itself is JSON error (defensive check)
    if (blob.type.includes('json')) {
      const text = await blob.text();
      let errorMsg = 'تعذر التحميل. يرجى تسجيل الدخول والتأكد من صلاحية حسابك.';
      try {
        const json = JSON.parse(text);
        if (json.msg) errorMsg = json.msg;
      } catch {}

      if (typeof window !== 'undefined' && (window as any).alert) {
        alert(`⚠️ ${errorMsg}`);
      }
      return false;
    }

    // Sanitize extension and determine clean MIME type
    let ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (!ext || ext === fileName.toLowerCase()) {
      const mimeSub = blob.type.split(';')[0].split('/')[1];
      ext = (mimeSub && mimeSub !== 'octet-stream') ? (mimeSub === 'jpeg' ? 'jpg' : mimeSub) : 'pdf';
      fileName += `.${ext}`;
    }

    const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    const isMobile = /Android|iPhone|iPad|iPod/i.test(ua);
    const isInAppBrowser = /WhatsApp|FBAN|FBAV|Instagram|Line|Snapchat/i.test(ua);

    // Derive explicit mimeType for mobile share sheet
    let mimeType = blob.type.split(';')[0];
    if (!mimeType || mimeType === 'application/octet-stream') {
      if (ext === 'pdf') mimeType = 'application/pdf';
      else if (ext === 'jpg' || ext === 'jpeg') mimeType = 'image/jpeg';
      else if (ext === 'png') mimeType = 'image/png';
      else mimeType = 'application/pdf';
    }

    // 2. Desktop Chrome/Edge Native "Save As" Picker (showSaveFilePicker)
    if (!isMobile && typeof window !== 'undefined' && typeof (window as any).showSaveFilePicker === 'function') {
      try {
        const fileHandle = await (window as any).showSaveFilePicker({
          suggestedName: fileName,
          types: [{ description: `${ext.toUpperCase()} File`, accept: { [mimeType]: ['.' + ext] } }]
        });
        if (fileHandle) {
          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
          return true;
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return false; // User explicitly cancelled picker
      }
    }

    // 3. Mobile Native OS "Save As / Share" Picker (iOS Save to Files / Android Share Sheet)
    if (isMobile && typeof navigator !== 'undefined' && navigator.share) {
      try {
        const file = new File([blob], fileName, { type: mimeType });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: fileName,
          });
          return true;
        }
      } catch (err: any) {
        if (err.name === 'AbortError') return false;
        console.warn('Mobile native share attempt failed:', err);
      }
    }

    // 4. WhatsApp / In-App WebView Special Fallback: Convert to Data URL
    if (isInAppBrowser || isMobile) {
      try {
        const reader = new FileReader();
        const dataUrlPromise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        const dataUrl = await dataUrlPromise;

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = fileName;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        setTimeout(() => {
          if (document.body.contains(link)) document.body.removeChild(link);
        }, 1000);
        return true;
      } catch (dataUrlErr) {
        console.warn('Data URL fallback failed:', dataUrlErr);
      }
    }

    // 5. Standard Browser Link Download (<a download>)
    let downloadBlob = blob;
    if (isMobile && blob.type !== 'application/octet-stream') {
      downloadBlob = new Blob([blob], { type: 'application/octet-stream' });
    }
    const url = URL.createObjectURL(downloadBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      if (document.body.contains(link)) document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 1000);

    return true;
  } catch (err: any) {
    console.error('Universal downloadFile failed:', err);
    if (typeof window !== 'undefined' && (window as any).alert) {
      alert(`⚠️ ${err.message || 'تعذر تحميل الملف.'}`);
    }
    return false;
  }
};

// Aliases for full backwards compatibility across legacy references
export const saveFileWithPicker = downloadFile;
export const isFileSystemAccessSupported = (): boolean => {
  if (typeof window === 'undefined') return false;
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i.test(navigator.userAgent || '');
  return !isMobile && typeof (window as any).showSaveFilePicker === 'function';
};
export const getFileSystemHandle = async (name: string) => null;
export const shareFileWithNativeSheet = downloadFile;
