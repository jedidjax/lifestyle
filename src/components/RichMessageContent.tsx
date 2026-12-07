import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import katex from 'katex';
import { FunctionGraphCard, GraphSpec } from './FunctionGraphCard';

function renderInlineSegments(text: string): React.ReactNode[] {
  // Split LaTeX inline ($...$), inline code (`...`), bold (**...**), and italic (*...*)
  const tokenRegex = /(\$[^$\n]+?\$|`[^`\n]+?`|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const tex = part.slice(1, -1).trim();
      try {
        const html = katex.renderToString(tex, {
          displayMode: false,
          throwOnError: false,
        });
        return <span key={idx} dangerouslySetInnerHTML={{ __html: html }} />;
      } catch {
        return <span key={idx}>{part}</span>;
      }
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {renderInlineSegments(part.slice(2, -2))}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {renderInlineSegments(part.slice(1, -1))}
        </em>
      );
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const CodeBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="my-2 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-900 text-slate-100">
      <div className="px-3 py-1.5 bg-slate-800/90 flex items-center justify-between text-[11px] text-slate-300">
        <span className="font-mono uppercase">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>
      <pre className="p-3 text-xs font-mono overflow-x-auto leading-relaxed">{code}</pre>
    </div>
  );
};

function ProseSection({ text }: { text: string }) {
  // Handle display math blocks $$...$$ first
  const mathSplit = text.split(/(\$\$[\s\S]+?\$\$)/g);

  return (
    <>
      {mathSplit.map((segment, sIdx) => {
        if (segment.startsWith('$$') && segment.endsWith('$$')) {
          const tex = segment.slice(2, -2).trim();
          try {
            const html = katex.renderToString(tex, {
              displayMode: true,
              throwOnError: false,
            });
            return (
              <div
                key={sIdx}
                className="my-2 overflow-x-auto"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          } catch {
            return (
              <div key={sIdx} className="my-1 font-mono text-xs">
                {segment}
              </div>
            );
          }
        }

        const lines = segment.split('\n');
        const elements: React.ReactNode[] = [];
        let i = 0;

        while (i < lines.length) {
          const line = lines[i];
          const trimmed = line.trim();

          if (!trimmed) {
            i++;
            continue;
          }

          // Headings
          const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
          if (headingMatch) {
            const level = headingMatch[1].length;
            const titleText = headingMatch[2];
            const cls =
              level === 1
                ? 'text-sm font-extrabold text-slate-900 dark:text-white mt-3 mb-1.5'
                : level === 2
                ? 'text-[13px] font-bold text-slate-900 dark:text-white mt-2.5 mb-1'
                : 'text-xs font-bold text-slate-800 dark:text-slate-100 mt-2 mb-1';
            elements.push(
              <div key={`h-${i}`} className={cls}>
                {renderInlineSegments(titleText)}
              </div>
            );
            i++;
            continue;
          }

          // Markdown table
          if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|')) {
            const tableLines: string[] = [];
            while (i < lines.length && lines[i].trim().startsWith('|')) {
              tableLines.push(lines[i].trim());
              i++;
            }
            const parseRow = (row: string) =>
              row
                .split('|')
                .slice(1, -1)
                .map((cell) => cell.trim());

            const headers = parseRow(tableLines[0]);
            const bodyRows = tableLines.slice(2).map(parseRow);

            elements.push(
              <div key={`tbl-${i}`} className="my-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-200/60 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                    <tr>
                      {headers.map((h, hIdx) => (
                        <th key={hIdx} className="px-2.5 py-1.5 font-bold border-b border-slate-200 dark:border-slate-700">
                          {renderInlineSegments(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {bodyRows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b last:border-b-0 border-slate-200/70 dark:border-slate-800">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-2.5 py-1.5">
                            {renderInlineSegments(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            continue;
          }

          // Unordered list
          if (/^[-*•]\s+/.test(trimmed)) {
            const items: string[] = [];
            while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
              items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
              i++;
            }
            elements.push(
              <ul key={`ul-${i}`} className="my-1.5 pl-4 space-y-1 list-disc marker:text-[#159957]">
                {items.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {renderInlineSegments(item)}
                  </li>
                ))}
              </ul>
            );
            continue;
          }

          // Ordered list
          if (/^\d+[.)]\s+/.test(trimmed)) {
            const items: string[] = [];
            while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
              items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
              i++;
            }
            elements.push(
              <ol key={`ol-${i}`} className="my-1.5 pl-4 space-y-1 list-decimal marker:font-semibold marker:text-[#159957]">
                {items.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {renderInlineSegments(item)}
                  </li>
                ))}
              </ol>
            );
            continue;
          }

          // Blockquote
          if (trimmed.startsWith('>')) {
            const quoteLines: string[] = [];
            while (i < lines.length && lines[i].trim().startsWith('>')) {
              quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
              i++;
            }
            elements.push(
              <blockquote
                key={`bq-${i}`}
                className="my-2 px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 text-slate-700 dark:text-slate-200"
              >
                {quoteLines.map((ql, qIdx) => (
                  <p key={qIdx}>{renderInlineSegments(ql)}</p>
                ))}
              </blockquote>
            );
            continue;
          }

          // Regular paragraph
          const paraLines: string[] = [];
          while (
            i < lines.length &&
            lines[i].trim() !== '' &&
            !/^(#{1,3}\s+|[-*•]\s+|\d+[.)]\s+|>\s?|\|)/.test(lines[i].trim())
          ) {
            paraLines.push(lines[i].trim());
            i++;
          }
          elements.push(
            <p key={`p-${i}`} className="my-1 leading-relaxed">
              {renderInlineSegments(paraLines.join(' '))}
            </p>
          );
        }

        return <React.Fragment key={sIdx}>{elements}</React.Fragment>;
      })}
    </>
  );
}

export const RichMessageContent: React.FC<{
  content: string;
  isStreaming?: boolean;
}> = ({ content, isStreaming }) => {
  if (!content) return null;

  // Hide incomplete fenced ```graph JSON while streaming so raw JSON never flickers on screen
  const cleanedContent = isStreaming
    ? content.replace(/```graph[\s\S]*$/i, '\n*Tracé de la courbe en cours...*')
    : content;

  const segments = cleanedContent.split(/(```[\w-]*\s*[\s\S]*?```)/g);

  return (
    <div className="space-y-1.5 text-[13px] break-words">
      {segments.map((seg, idx) => {
        const fenceMatch = seg.match(/^```([\w-]*)\s*([\s\S]*?)```$/);
        if (fenceMatch) {
          const lang = (fenceMatch[1] || '').toLowerCase();
          const body = (fenceMatch[2] || '').trim();
          if (lang === 'graph') {
            try {
              const parsed = JSON.parse(body) as GraphSpec;
              if (parsed && Array.isArray(parsed.curves) && parsed.curves.length > 0) {
                return <FunctionGraphCard key={idx} spec={parsed} />;
              }
            } catch {
              return null;
            }
          }
          return <CodeBlock key={idx} lang={lang} code={body} />;
        }

        if (!seg.trim()) return null;
        return <ProseSection key={idx} text={seg} />;
      })}
    </div>
  );
};
