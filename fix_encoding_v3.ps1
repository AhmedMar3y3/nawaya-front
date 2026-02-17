
$path = "e:\Dubai\Magdy\nawayav3\pages\ProfilePage.tsx"
$lines = Get-Content -Path $path

# Line 951 in 1-based view is index 950
$lines[950] = '                                                                                    <span className="text-[10px] text-slate-400 mt-0.5">معاينة الملف</span>'

# Line 976 in 1-based view is index 975
$lines[975] = "                                                                                    <span className=""text-[10px] text-teal-400/70 font-bold uppercase tracking-wider"">{media.type === 'audio' ? 'ملف صوتي' : 'ملف مرئي'}</span>"

# Line 983 in 1-based view is index 982
$lines[982] = '                                                                                    <video controls controlsList="nodownload" onContextMenu={(e: React.MouseEvent) => e.preventDefault()} src={media.value} className="w-full aspect-video object-cover">متصفحك لا يدعم تشغيل الفيديو.</video>'

$lines | Set-Content -Path $path -Encoding UTF8
Write-Host "Fixed encoding issues v3."
