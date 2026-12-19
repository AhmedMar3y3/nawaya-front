import React, { useMemo, useState } from 'react';
import { ChevronDownIcon, DocumentTextIcon } from './icons';

interface WorkshopTextCardProps {
    content: string;
    title?: string | null;   // عنوان النص من الـ API (حتى 255 حرفًا). النصوص القديمة قد تصل بعنوان null
}

type Block = { kind: 'heading' | 'bullet' | 'paragraph' | 'gap'; text: string };

const FALLBACK_TITLE = 'نص الورشة';

const normalize = (raw: string) => (raw || '').replace(/\r\n?/g, '\n');

// «# » عنوان فرعي، «- » أو «• » نقطة، وما سواهما فقرة. الأسطر الفارغة المتتالية تُدمج.
const parseText = (body: string): Block[] => {
    const blocks: Block[] = [];
    for (const original of body.split('\n')) {
        const line = original.trim();
        if (!line) {
            if (blocks.length && blocks[blocks.length - 1].kind !== 'gap') blocks.push({ kind: 'gap', text: '' });
            continue;
        }
        if (/^#{1,3}\s+/.test(line)) blocks.push({ kind: 'heading', text: line.replace(/^#{1,3}\s+/, '') });
        else if (/^[-•]\s+/.test(line)) blocks.push({ kind: 'bullet', text: line.replace(/^[-•]\s+/, '') });
        else blocks.push({ kind: 'paragraph', text: line });
    }
    while (blocks.length && blocks[blocks.length - 1].kind === 'gap') blocks.pop();
    return blocks;
};

const block = (e: React.SyntheticEvent) => e.preventDefault();

// نص عادي بلا HTML: React يهرّب كل شيء. الأسطر الطويلة بلا مسافات تلتف، والاتجاه يُحدَّد لكل سطر (عربي أو مختلط).
const wrapStyle: React.CSSProperties = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' };

/**
 * بطاقة نص ضمن «محتويات الورشة»: عنوان مطوي، وبالضغط عليه يظهر النص كاملًا.
 * النسخ والقص والتحديد والضغط الطويل والسحب والطباعة معطّلة. هذا رادع للمحاولة العادية فقط، ولا يمنع لقطة الشاشة.
 */
const WorkshopTextCard: React.FC<WorkshopTextCardProps> = ({ content, title }) => {
    const [open, setOpen] = useState(false);
    const shownTitle = (title ?? '').trim() || FALLBACK_TITLE;
    const blocks = useMemo(() => parseText(normalize(content)), [content]);

    return (
        <div
            className="w-full rounded-xl bg-gradient-to-r from-slate-800/80 to-slate-900/80 border border-white/5 hover:border-green-500/30 transition-all duration-300 overflow-hidden print:hidden"
            onClick={(e) => e.stopPropagation()}
        >
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                className="w-full flex items-center gap-x-4 p-4 text-right hover:bg-slate-800/50 transition-colors"
            >
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500/10 text-green-400 flex-shrink-0">
                    <DocumentTextIcon className="w-5 h-5" />
                </div>
                <div className="flex-grow flex flex-col items-start min-w-0">
                    <span className="font-bold text-white text-sm sm:text-base leading-snug" style={{ overflowWrap: 'anywhere' }}>{shownTitle}</span>
                    <span className="text-[10px] text-slate-300 mt-0.5">{open ? 'اضغطي لإخفاء النص' : 'اضغطي لقراءة النص'}</span>
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
            </button>

            {open && (
                <div
                    className="px-4 pb-4"
                    onCopy={block}
                    onCut={block}
                    onContextMenu={block}
                    onDragStart={block}
                    style={{ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as React.CSSProperties}
                >
                    <div className="rounded-lg bg-slate-950/50 border-r-2 border-green-500/40 p-4 text-right" dir="rtl">
                        {blocks.map((b, i) => {
                            if (b.kind === 'gap') return <div key={i} className="h-3" />;
                            if (b.kind === 'heading') return <h5 key={i} dir="auto" style={wrapStyle} className="text-base font-bold text-green-300 mt-2 mb-1 leading-8">{b.text}</h5>;
                            if (b.kind === 'bullet') return (
                                <div key={i} dir="auto" className="flex items-start gap-x-2 text-sm sm:text-base text-slate-200 leading-8">
                                    <span className="mt-3 w-1.5 h-1.5 rounded-full bg-green-400/80 flex-shrink-0" />
                                    <span style={wrapStyle} className="min-w-0">{b.text}</span>
                                </div>
                            );
                            return <p key={i} dir="auto" style={wrapStyle} className="text-sm sm:text-base text-slate-200 leading-8">{b.text}</p>;
                        })}
                    </div>
                    <div className="mt-3 text-center">
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="text-xs font-bold text-slate-300 hover:text-white border border-white/10 hover:border-green-500/40 rounded-full px-4 py-1.5 transition-colors"
                        >
                            إغلاق
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default WorkshopTextCard;
