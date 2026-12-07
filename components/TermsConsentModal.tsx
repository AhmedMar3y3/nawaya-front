import React, { useEffect, useMemo, useState } from 'react';
import { CloseIcon } from './icons';

interface TermsConsentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAccept: () => void;
    workshopTitle: string;
    heading?: string;
    // Either dashboard HTML (workshop_policy) or plain lines (general terms fallback)
    html?: string;
    lines?: string[];
    // Type of the workshop: when 'online' or 'inperson' only that part of the policy is shown.
    workshopKind?: 'online' | 'inperson' | 'both';
}

// Formatting for dashboard rich text (headings, paragraphs, lists) so it reads clearly.
const POLICY_CLASSES = [
    'text-slate-200 text-[15px] leading-8 workshop-policy-content text-right',
    // headings (bold lines / h tags) in rose-fuchsia, with space above
    '[&_b]:block [&_strong]:block [&_b]:mt-6 [&_strong]:mt-6 [&_b]:mb-2 [&_strong]:mb-2',
    '[&_b]:text-fuchsia-300 [&_strong]:text-fuchsia-300 [&_b]:font-bold [&_strong]:font-bold',
    '[&_b:first-child]:mt-0 [&_strong:first-child]:mt-0',
    '[&_h1]:text-fuchsia-300 [&_h2]:text-fuchsia-300 [&_h3]:text-fuchsia-300 [&_h4]:text-fuchsia-300',
    '[&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-bold [&_h4]:font-bold [&_h1]:mt-6 [&_h2]:mt-6 [&_h3]:mt-6 [&_h4]:mt-6 [&_h1]:mb-2 [&_h2]:mb-2 [&_h3]:mb-2 [&_h4]:mb-2',
    // paragraphs and lists
    '[&_p]:mb-3 [&_p:last-child]:mb-0',
    '[&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pr-6 [&_ol]:pr-6 [&_ul]:my-2 [&_ol]:my-2',
    '[&_li]:mb-2 [&_li]:pl-0 [&_li]:marker:text-fuchsia-400',
].join(' ');

// Dashboard text can hold several titled parts, e.g. «• شروط وسياسة الورشة (حضوري)» and «(أونلاين)».
// Each part is shown on its own card with a background. Matching is tolerant: optional bullet,
// optional closing parenthesis, optional colon, heading may be wrapped in tags.
const BULLETS = '•·●▪*\\-–—';
const HEADING_HTML = new RegExp(`(?:<(?!\\/)[^>]+>\\s*)*[${BULLETS}]?\\s*شروط\\s+وسياسة\\s+الورش(?:ة)?\\s*\\(([^)<\\n]*)\\)?\\s*:?\\s*(?:<\\/[^>]+>\\s*)*`, 'g');
const HEADING_LINE = new RegExp(`^[\\s${BULLETS}]*شروط\\s+وسياسة\\s+الورش(?:ة)?\\s*\\(([^)]*)\\)?\\s*:?\\s*$`);
type PolicyKind = 'online' | 'inperson';
const cleanLabel = (label: string) => label.replace(/&nbsp;/g, ' ').replace(/\u00a0/g, ' ').trim();
const kindOf = (label: string): PolicyKind | undefined => {
    const l = cleanLabel(label);
    if (/حضور/.test(l)) return 'inperson';
    if (/[أا]ونلاين|إنترنت|الانترنت|عن بعد/.test(l)) return 'online';
    return undefined;
};
const makeTitle = (label: string) => {
    const kind = kindOf(label);
    if (kind === 'online') return 'الورش الأونلاين';
    if (kind === 'inperson') return 'الورش الحضورية';
    return `شروط وسياسة الورشة (${cleanLabel(label)})`;
};

interface PolicySection { title?: string; kind?: PolicyKind; html?: string; lines?: string[]; }

const hasText = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0/g, ' ').trim().length > 0;
const trimBody = (html: string) => html.replace(/^(?:\s|<br\s*\/?>|&nbsp;)+/i, '').replace(/(?:\s|<br\s*\/?>|&nbsp;)+$/i, '');

const splitHtml = (html: string): PolicySection[] => {
    const matches = Array.from(html.matchAll(HEADING_HTML));
    if (matches.length === 0) return [{ html }];
    const out: PolicySection[] = [];
    const intro = trimBody(html.slice(0, matches[0].index));
    if (hasText(intro)) out.push({ html: intro });
    matches.forEach((m, i) => {
        const start = (m.index ?? 0) + m[0].length;
        const end = i + 1 < matches.length ? (matches[i + 1].index ?? html.length) : html.length;
        const body = trimBody(html.slice(start, end));
        if (hasText(body)) out.push({ title: makeTitle(m[1] || ''), kind: kindOf(m[1] || ''), html: body });
    });
    return out;
};

const splitLines = (lines: string[]): PolicySection[] => {
    const out: PolicySection[] = [];
    let cur: PolicySection = { lines: [] };
    const flush = () => { if (cur.title || (cur.lines && cur.lines.length)) out.push(cur); };
    lines.forEach(line => {
        const m = line.match(HEADING_LINE);
        if (m) { flush(); cur = { title: makeTitle(m[1] || ''), kind: kindOf(m[1] || ''), lines: [] }; }
        else cur.lines!.push(line.replace(new RegExp(`^[\\s${BULLETS}]+`), ''));
    });
    flush();
    return out;
};

// Online first, then in-person; for a workshop of one type only its own part is shown.
// If the dashboard text has no matching part, everything is shown (never hide the terms).
const arrangeSections = (all: PolicySection[], workshopKind?: 'online' | 'inperson' | 'both'): PolicySection[] => {
    const rank = (sec: PolicySection) => (sec.kind === 'online' ? 1 : sec.kind === 'inperson' ? 2 : 0);
    const ordered = all.map((sec, i) => ({ sec, i })).sort((a, b) => rank(a.sec) - rank(b.sec) || a.i - b.i).map(x => x.sec);
    if (workshopKind !== 'online' && workshopKind !== 'inperson') return ordered;
    const filtered = ordered.filter(sec => !sec.kind || sec.kind === workshopKind);
    return filtered.some(sec => sec.kind === workshopKind) ? filtered : ordered;
};

export const TermsConsentModal: React.FC<TermsConsentModalProps> = ({ isOpen, onClose, onAccept, workshopTitle, heading, html, lines, workshopKind }) => {
    const [agreed, setAgreed] = useState(false);

    useEffect(() => {
        if (isOpen) setAgreed(false);
    }, [isOpen]);

    const sections = useMemo<PolicySection[]>(() => {
        return arrangeSections(html ? splitHtml(html) : splitLines(lines || []), workshopKind);
    }, [html, lines, workshopKind]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center z-[120] p-4 animate-in fade-in duration-300"
            onClick={onClose}
        >
            <div
                className="bg-theme-gradient text-slate-200 border border-fuchsia-500/50 rounded-2xl w-full max-w-lg max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
                dir="rtl"
            >
                <div className="p-4 flex justify-between items-center border-b border-fuchsia-500/30 flex-shrink-0">
                    <span className="text-white font-bold text-lg">{heading || 'الشروط والأحكام'}</span>
                    <button
                        onClick={onClose}
                        aria-label="إغلاق"
                        className="p-1 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                    >
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-5 overflow-y-auto flex-1 min-h-0 space-y-4">
                    <h3 className="text-base font-bold text-white leading-relaxed">
                        ورشة «{workshopTitle}»
                    </h3>
                    {sections.map((sec, i) => (
                        <section key={i} className="rounded-xl border border-fuchsia-500/30 bg-black/25 overflow-hidden text-right">
                            {sec.title && (
                                <h4 className="px-4 py-2.5 bg-fuchsia-500/15 border-b border-fuchsia-500/20 text-white font-bold text-sm">
                                    {sec.title}
                                </h4>
                            )}
                            <div className="p-4">
                                {sec.html ? (
                                    <div className={POLICY_CLASSES} dangerouslySetInnerHTML={{ __html: sec.html }} />
                                ) : (
                                    <ol className="list-decimal pr-6 space-y-3 text-slate-200 text-[15px] leading-8 marker:text-fuchsia-400">
                                        {(sec.lines || []).map((line, index) => (
                                            <li key={index}>{line}</li>
                                        ))}
                                    </ol>
                                )}
                            </div>
                        </section>
                    ))}
                </div>

                <div className="p-5 border-t border-fuchsia-500/30 space-y-4 flex-shrink-0" style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}>
                    <label className="flex items-start gap-x-3 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            className="mt-1 w-5 h-5 accent-fuchsia-500 flex-shrink-0"
                        />
                        <span className="text-sm text-white font-medium leading-relaxed">قرأتُ الشروط والأحكام وأوافق عليها.</span>
                    </label>
                    <div className="flex flex-col gap-3">
                        <button
                            onClick={onAccept}
                            disabled={!agreed}
                            className="w-full bg-gradient-to-r from-purple-800 to-pink-600 enabled:hover:from-purple-700 enabled:hover:to-pink-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-purple-900/30 border border-fuchsia-500/20 transition-all enabled:hover:scale-[1.02] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            أوافق وأتابع
                        </button>
                        <button
                            onClick={onClose}
                            className="w-full bg-white/5 hover:bg-white/10 text-white/80 font-bold py-3 rounded-xl border border-white/10 transition-all"
                        >
                            رجوع
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TermsConsentModal;
