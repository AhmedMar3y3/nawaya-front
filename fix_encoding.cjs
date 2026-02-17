const fs = require('fs');
const path = 'e:\\Dubai\\Magdy\\nawayav3\\pages\\ProfilePage.tsx';

try {
    let content = fs.readFileSync(path, 'utf8');
    let lines = content.split(/\r?\n/);
    let updated = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        // 1. Fix "Preview File" text
        if (line.includes('text-slate-400 mt-0.5')) {
            console.log('Found Preview File line at ' + (i + 1));
            lines[i] = '                                                                                    <span className="text-[10px] text-slate-400 mt-0.5">معاينة الملف</span>';
            updated = true;
        }

        // 2. Fix "Direct Download" title
        // Look for title="..." where next line has text-green-400 (Download button class)
        if (line.trim().startsWith('title="') && lines[i + 1] && lines[i + 1].includes('text-green-400')) {
            console.log('Found Download Title line at ' + (i + 1));
            lines[i] = '                                                                                title="تحميل مباشر"';
            updated = true;
        }

        // 3. Fix "Audio/Video File" text
        if (line.includes('text-teal-400/70 font-bold uppercase tracking-wider')) {
            console.log('Found Audio/Video text line at ' + (i + 1));
            lines[i] = '                                                                                    <span className="text-[10px] text-teal-400/70 font-bold uppercase tracking-wider">{media.type === \'audio\' ? \'ملف صوتي\' : \'ملف مرئي\'}</span>';
            updated = true;
        }

        // 4. Fix Video not supported text
        if (line.includes('<video controls controlsList="nodownload"')) {
            console.log('Found Video tag line at ' + (i + 1));
            lines[i] = '                                                                                    <video controls controlsList="nodownload" onContextMenu={(e: React.MouseEvent) => e.preventDefault()} src={media.value} className="w-full aspect-video object-cover">متصفحك لا يدعم تشغيل الفيديو.</video>';
            updated = true;
        }
    }

    if (updated) {
        fs.writeFileSync(path, lines.join('\n'), 'utf8');
        console.log('Successfully updated ProfilePage.tsx with correct encoding.');
    } else {
        console.log('No matching lines found to update.');
    }

} catch (err) {
    console.error('Error updating file:', err);
}
