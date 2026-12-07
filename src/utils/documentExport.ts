function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineHtml(raw: string): string {
  return escapeHtml(raw)
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>');
}

function markdownToPrintableHtml(markdown: string, title: string, authorLabel: string): string {
  // Strip ```graph blocks from printed/Word document cleanly
  const cleaned = markdown.replace(/```graph[\s\S]*?```/gi, '').trim();
  const lines = cleaned.split('\n');
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      closeLists();
      continue;
    }
    const hMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (hMatch) {
      closeLists();
      const lvl = hMatch[1].length;
      htmlParts.push(`<h${lvl}>${formatInlineHtml(hMatch[2])}</h${lvl}>`);
      continue;
    }
    if (/^[-*•]\s+/.test(trimmed)) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${formatInlineHtml(trimmed.replace(/^[-*•]\s+/, ''))}</li>`);
      continue;
    }
    if (/^\d+[.)]\s+/.test(trimmed)) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${formatInlineHtml(trimmed.replace(/^\d+[.)]\s+/, ''))}</li>`);
      continue;
    }
    closeLists();
    htmlParts.push(`<p>${formatInlineHtml(trimmed)}</p>`);
  }
  closeLists();

  const dateStr = new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="fr">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; line-height: 1.6; max-width: 780px; margin: 32px auto; padding: 0 24px; }
    .doc-header { border-bottom: 2px solid #159957; padding-bottom: 12px; margin-bottom: 22px; }
    .doc-brand { color: #159957; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
    .doc-meta { color: #64748b; font-size: 12px; margin-top: 4px; }
    h1 { font-size: 22px; color: #0f172a; margin: 18px 0 10px; }
    h2 { font-size: 17px; color: #0e6238; margin: 16px 0 8px; }
    h3 { font-size: 15px; color: #1e293b; margin: 14px 0 6px; }
    p { margin: 8px 0; font-size: 14px; }
    ul, ol { margin: 8px 0 8px 22px; font-size: 14px; }
    li { margin: 4px 0; }
    code { background: #f1f5f9; padding: 2px 5px; border-radius: 4px; font-family: Consolas, monospace; font-size: 13px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <div class="doc-brand">SYNAPSE COACH · Document généré</div>
    <div class="doc-meta">${escapeHtml(authorLabel)} · ${escapeHtml(dateStr)}</div>
  </div>
  ${htmlParts.join('\n  ')}
</body>
</html>`;
}

export function downloadWordDocument(content: string, authorLabel: string, fileBase = 'document-synapse') {
  const html = markdownToPrintableHtml(content, 'Document SYNAPSE COACH', authorLabel);
  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileBase}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printDocumentAsPdf(content: string, authorLabel: string) {
  const html = markdownToPrintableHtml(content, 'Document SYNAPSE COACH', authorLabel);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  }, 250);
}
