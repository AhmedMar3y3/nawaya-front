// Utility to dynamically load external scripts on demand
// This reduces initial page load by only loading heavy libraries when needed

type ScriptName = 'xlsx' | 'jspdf' | 'html2canvas';

const SCRIPT_URLS: Record<ScriptName, string> = {
    xlsx: 'https://cdn.sheetjs.com/xlsx-latest/package/dist/xlsx.full.min.js',
    jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    html2canvas: 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
};

const loadedScripts = new Set<ScriptName>();
const loadingPromises = new Map<ScriptName, Promise<void>>();

/**
 * Dynamically loads an external script if not already loaded
 * @param scriptName - Name of the script to load
 * @returns Promise that resolves when script is loaded
 */
export const loadScript = async (scriptName: ScriptName): Promise<void> => {
    // Return immediately if already loaded
    if (loadedScripts.has(scriptName)) {
        return Promise.resolve();
    }

    // Return existing promise if currently loading
    if (loadingPromises.has(scriptName)) {
        return loadingPromises.get(scriptName)!;
    }

    // Create new loading promise
    const promise = new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = SCRIPT_URLS[scriptName];
        script.async = true;

        script.onload = () => {
            loadedScripts.add(scriptName);
            loadingPromises.delete(scriptName);
            resolve();
        };

        script.onerror = () => {
            loadingPromises.delete(scriptName);
            reject(new Error(`Failed to load script: ${scriptName}`));
        };

        document.head.appendChild(script);
    });

    loadingPromises.set(scriptName, promise);
    return promise;
};

/**
 * Load multiple scripts in parallel
 * @param scriptNames - Array of script names to load
 * @returns Promise that resolves when all scripts are loaded
 */
export const loadScripts = async (scriptNames: ScriptName[]): Promise<void> => {
    await Promise.all(scriptNames.map(name => loadScript(name)));
};

/**
 * Check if a script is loaded
 * @param scriptName - Name of the script to check
 * @returns true if loaded, false otherwise
 */
export const isScriptLoaded = (scriptName: ScriptName): boolean => {
    return loadedScripts.has(scriptName);
};
