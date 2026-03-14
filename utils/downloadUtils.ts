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
      // @ts-ignore - showSaveFilePicker is not in standard TS types yet
      const fileHandle = await window.showSaveFilePicker({
        suggestedName: suggestedName,
        types: [
          {
            description: suggestedName.split('.').pop()?.toUpperCase() + ' File',
            accept: {
              [blob.type || 'application/octet-stream']: ['.' + suggestedName.split('.').pop()],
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
