/**
 * Checks if the browser supports the File System Access API (showSaveFilePicker).
 */
export const isFileSystemAccessSupported = (): boolean => {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
};

/**
 * Prompts the user to save a file using the "Save As" dialog if supported,
 * otherwise falls back to the standard download behavior.
 * 
 * @param blob The blob content to save
 * @param suggestedName The default filename suggested to the user
 */
export const saveFileWithPicker = async (blob: Blob, suggestedName: string) => {
  if (isFileSystemAccessSupported()) {
    try {
      // Sanitize MIME type (remove charset=utf-8 etc.)
      const mimeType = blob.type.split(';')[0] || 'application/octet-stream';
      
      // Extract extension but ensure it's not empty
      let ext = suggestedName.split('.').pop()?.toLowerCase() || '';
      if (!ext || ext === suggestedName.toLowerCase()) {
         // Fallback based on mimeType if no extension in name
         ext = mimeType.split('/')[1] || 'bin';
      }

      // @ts-ignore - showSaveFilePicker is not in standard TS types yet
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: suggestedName,
        types: [
          {
            description: ext.toUpperCase() + ' File',
            accept: {
              [mimeType]: ['.' + ext],
            },
          },
        ],
      });
      
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // User cancelled the picker, do nothing
        return false;
      }
      console.error('File System Access API failed, falling back to legacy download:', err);
      // Fallback to legacy download on other errors
    }
  }

  // Legacy fallback: standard <a> tag download
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = suggestedName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Revoke the URL after a short delay
  setTimeout(() => URL.revokeObjectURL(url), 100);
  return true;
};
