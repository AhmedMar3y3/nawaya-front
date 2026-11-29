function safeUrl(value?: string | null) {
  try {
    const url = new URL(value || '');
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function sanitizeBioHtml(html: string) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const allowedTags = new Set(['P', 'BR', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U', 'BLOCKQUOTE', 'A', 'DIV', 'SPAN']);
  const blockedTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'TEMPLATE', 'SVG', 'MATH']);
  for (const element of Array.from(document.body.querySelectorAll('*'))) {
    if (blockedTags.has(element.tagName.toUpperCase())) { element.remove(); continue; }
    if (!allowedTags.has(element.tagName)) { element.replaceWith(...element.childNodes); continue; }
    const href = element.tagName === 'A' ? safeUrl(element.getAttribute('href')) : undefined;
    for (const attribute of Array.from(element.attributes)) element.removeAttribute(attribute.name);
    if (href) { element.setAttribute('href', href); element.setAttribute('target', '_blank'); element.setAttribute('rel', 'noopener noreferrer'); }
  }
  return document.body.textContent?.trim() ? document.body.innerHTML : '';
}
