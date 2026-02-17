
import os

file_path = r"e:\Dubai\Magdy\nawayav3\pages\ProfilePage.tsx"

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

# The range we observed in view_file was 931 to 976 (1-based), so 930 to 976 (0-based exclusive)
# Let's verify the start and end
start_idx = 930
end_idx = 976

print(f"Line {start_idx+1}: {lines[start_idx]}")
print(f"Line {end_idx}: {lines[end_idx-1]}")

# content to insert
new_content = """                                                                    {workshop.notes?.map((note, index) => (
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
"""

# Check if we are replacing the right thing
if "workshop.notes?.map" in lines[start_idx]:
    print("Found start tag correctly.")
else:
    print("Start tag mismatch!")
    # simple search
    for i, line in enumerate(lines):
        if "workshop.notes?.map" in line:
            print(f"Found actual start at {i+1}")
            start_idx = i
            break

# Find end tag
for i in range(start_idx, len(lines)):
    if "workshop.mediaFiles.map" in lines[i]: # checking inside the block
         pass
    if "))}" in lines[i] and "mediaFiles.map" not in lines[i] and i > start_idx + 10:
         # Need to be careful. The block ends with ))} for mediaFiles. map
         # The original code has:
         # 976:                                                                     ))}
         pass

# Let's rely on the count from view_file if the start matches
# 931 to 976 is the block
# lines[930] is line 931
# lines[976] is line 977 (which is outside, line 976 is lines[975])

# Safety check: Line 976 in view_file was ))}
# Line 977 was {workshop.certificatesIssued
if "certificatesIssued" in lines[start_idx + 46]: # 930 + 46 = 976. Line 977 is at index 976.
    print("End tag context seems correct (cert check).")
    # We want to replace from start_idx up to (but not including) the line with certificatesIssued
    end_idx = start_idx + 46
else:
    print("Structure might differ, searching for certificatesIssued...")
    for i in range(start_idx, len(lines)):
        if "certificatesIssued" in lines[i]:
            end_idx = i
            print(f"Found certificatesIssued at {i+1}")
            break

# Replace
lines[start_idx:end_idx] = [new_content + "\n"]

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(lines)

print("File updated successfully.")
