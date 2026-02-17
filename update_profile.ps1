
$path = "e:\Dubai\Magdy\nawayav3\pages\ProfilePage.tsx"
$lines = Get-Content -Path $path

$startLineNum = -1
$endLineNum = -1

for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i].Trim().StartsWith("{workshop.notes?.map((note, index) => (")) {
        $startLineNum = $i
    }
    if ($startLineNum -ne -1 -and $i -gt $startLineNum) {
        if ($lines[$i].Trim().StartsWith("{workshop.certificatesIssued && (")) {
            $endLineNum = $i
            break
        }
    }
}

if ($startLineNum -ne -1 -and $endLineNum -ne -1) {
    Write-Host "Found block from line $($startLineNum+1) to $($endLineNum)"
    
    $newBlock = @"
                                                                    {workshop.notes?.map((note, index) => (
                                                                        <div
                                                                            key={index}
                                                                            className="w-full flex items-center gap-x-2 rounded-xl bg-gradient-to-r from-slate-800/80 to-slate-900/80 border border-white/5 hover:border-green-500/30 transition-all duration-300 group shadow-lg overflow-hidden"
                                                                        >
                                                                            {/* Main Preview Action */}
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    onViewAttachment(note);
                                                                                }}
                                                                                className="flex-grow flex items-center gap-x-4 p-4 text-right hover:bg-slate-800/50 transition-colors"
                                                                            >
                                                                                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500/10 text-green-400 flex-shrink-0 group-hover:bg-green-500/20 transition-colors">
                                                                                    <DocumentTextIcon className="w-5 h-5" />
                                                                                </div>
                                                                                <div className="flex-grow flex flex-col items-start">
                                                                                    <span className="font-bold text-white text-sm sm:text-base group-hover:text-green-300 transition-colors truncate max-w-[150px] sm:max-w-none">
                                                                                        {note.name}
                                                                                    </span>
                                                                                    <span className="text-[10px] text-slate-400 mt-0.5">معاينة الملف</span>
                                                                                </div>
                                                                            </button>

                                                                            {/* Direct Download Button */}
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleDownloadNote(note);
                                                                                }}
                                                                                title="تحميل مباشر"
                                                                                className="p-4 text-green-400 hover:text-green-300 hover:bg-green-500/10 transition-all border-r border-white/5 flex items-center justify-center"
                                                                            >
                                                                                <DownloadIcon className="w-5 h-5 mx-auto" />
                                                                            </button>
                                                                        </div>
                                                                    ))}
                                                                    {workshop.mediaFiles && workshop.mediaFiles.length > 0 && workshop.mediaFiles.map((media, index) => (
                                                                        <div key={index} className="p-4 rounded-xl bg-gradient-to-br from-slate-800/60 to-slate-900/80 border border-white/5 shadow-xl">
                                                                            <div className="w-full flex items-center gap-x-4 text-right mb-4">
                                                                                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-teal-500/20 text-teal-400 flex-shrink-0 shadow-inner">
                                                                                    {media.type === 'audio' ? <MusicalNoteIcon className="w-5 h-5" /> : <VideoIcon className="w-5 h-5" />}
                                                                                </div>
                                                                                <div className="flex-grow flex flex-col">
                                                                                    <span className="font-bold text-white text-sm sm:text-base leading-tight">{media.name}</span>
                                                                                    <span className="text-[10px] text-teal-400/70 font-bold uppercase tracking-wider">{media.type === 'audio' ? 'ملف صوتي' : 'ملف مرئي'}</span>
                                                                                </div>
                                                                            </div>
                                                                            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black/40 shadow-inner">
                                                                                {(media.type === 'audio' || media.value?.toLowerCase().endsWith('.mp3') || media.value?.toLowerCase().endsWith('.m4a') || media.value?.toLowerCase().endsWith('.wav')) ? (
                                                                                    <div className="p-2 pt-1"><AudioPlayer key={index} src={media.value} className="w-full" /></div>
                                                                                ) : (
                                                                                    <video controls controlsList="nodownload" onContextMenu={(e: React.MouseEvent) => e.preventDefault()} src={media.value} className="w-full aspect-video object-cover">متصفحك لا يدعم تشغيل الفيديو.</video>
                                                                                )}
                                                                            </div>
                                                                            {media.notes && (
                                                                                <div className="mt-3 bg-white/5 p-3 rounded-lg border-r-2 border-teal-500/30">
                                                                                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">{media.notes}</p>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    ))}
"@

    # Handle array slicing manually to avoid index issues
    $finalContent = @()
    if ($startLineNum -gt 0) {
        $finalContent += $lines[0..($startLineNum-1)]
    }
    $finalContent += $newBlock -split '\r?\n'
    if ($endLineNum -lt $lines.Count) {
        $finalContent += $lines[$endLineNum..($lines.Count-1)]
    }

    $finalContent | Set-Content -Path $path -Encoding UTF8
    Write-Host "File updated."
} else {
    Write-Host "Block not found."
}
