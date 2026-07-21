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
/**
 * Prompts the user for a save location and returns a FileSystemFileHandle.
 * Should be called directly from a user gesture.
 */
export const getFileSystemHandle = async (suggestedName: string, mimeType: string = 'application/octet-stream') => {
  if (!isFileSystemAccessSupported()) return null;
  
  try {
    const ext = suggestedName.split('.').pop()?.toLowerCase() || 'pdf';
    // @ts-ignore
    return await window.showSaveFilePicker({
      suggestedName,
      types: [{
        description: ext.toUpperCase() + ' File',
        accept: { [mimeType]: ['.' + ext] }
      }]
    });
  } catch (err: any) {
    if (err.name === 'AbortError') return null;
    console.error('getFileSystemHandle failed:', err);
    return null;
  }
};

/**
 * Prompts the user to save a file using the "Save As" dialog if supported,
 * otherwise falls back to the standard download behavior.
 * 
 * @param blob The blob content to save
 * @param suggestedName The default filename suggested to the user
 * @param existingHandle Optional pre-obtained FileSystemFileHandle
 */
export const saveFileWithPicker = async (blob: Blob, suggestedName: string, existingHandle?: any) => {
  if (isFileSystemAccessSupported()) {
    try {
      // Sanitize MIME type (remove charset=utf-8 etc.)
      const mimeType = blob.type.split(';')[0] || 'application/octet-stream';
      
      const fileHandle = existingHandle || await (async () => {
          // Extract extension but ensure it's not empty
          let ext = suggestedName.split('.').pop()?.toLowerCase() || '';
          if (!ext || ext === suggestedName.toLowerCase()) {
             // Fallback based on mimeType if no extension in name
             ext = mimeType.split('/')[1] || 'bin';
          }

          console.log('Attempting showSaveFilePicker with:', suggestedName, mimeType);
          // @ts-ignore - showSaveFilePicker is not in standard TS types yet
          return await window.showSaveFilePicker({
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
      })();
      
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      console.log('File saved successfully via picker');
      return true;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('User cancelled picker');
        return false; // cancelled — do not proceed to legacy download
      }
      console.error('File System Access API failed:', err);
      return false; // other errors — also don't fall through to legacy download
    }
  } else {
    console.log('File System Access API not supported in this browser/context');
  }

  // Legacy fallback: standard <a> tag download (only reached when FS API not supported at all)
  let downloadBlob = blob;
  
  // Safari/iOS specific: force octet-stream for better download prompt handling if it's a common previewable type
  const isSafari = typeof navigator !== 'undefined' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  const isPDF = blob.type.includes('pdf');
  const isImage = blob.type.includes('image');
  
  if (isSafari && (isPDF || isImage) && blob.type !== 'application/octet-stream') {
    console.log('Safari detected, forcing application/octet-stream to trigger download prompt');
    downloadBlob = new Blob([blob], { type: 'application/octet-stream' });
  }

  const url = URL.createObjectURL(downloadBlob);
  const link = document.createElement('a');
  link.href = url;
  
  // Ensure we have an extension in the filename
  let name = suggestedName;
  if (!name.includes('.')) {
      const ext = blob.type.split('/')[1]?.split(';')[0] || 'pdf';
      name += `.${ext}`;
  }
  
  link.download = name;
  document.body.appendChild(link);
  
  // For iOS Safari, clicking the link sometimes needs to be very direct
  link.click();
  
  document.body.removeChild(link);
  
  // Revoke the URL after a short delay
  setTimeout(() => URL.revokeObjectURL(url), 200);
  return true;
};
