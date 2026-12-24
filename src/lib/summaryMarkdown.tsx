import React from "react";

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;

function renderInlineNodes(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(INLINE_PATTERN);
  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-neutral-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-primary-100/80 px-1 py-0.5 font-mono text-xs text-primary-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

export function renderSummaryMarkdown(content: string): React.ReactNode {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = () => {
    if (bulletBuffer.length === 0) return;
    const listIndex = blocks.length;
    blocks.push(
      <ul key={`list-${listIndex}`} className="list-disc space-y-1.5 pl-5 text-neutral-800">
        {bulletBuffer.map((item, idx) => (
          <li key={`item-${listIndex}-${idx}`} className="[overflow-wrap:anywhere]">
            {renderInlineNodes(item, `item-${listIndex}-${idx}`)}
          </li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  lines.forEach((line, index) => {
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1]);
      return;
    }
    flushBullets();
    blocks.push(
      <p key={`p-${index}`} className="text-neutral-800 [overflow-wrap:anywhere]">
        {renderInlineNodes(line, `p-${index}`)}
      </p>
    );
  });

  flushBullets();

  return <div className="space-y-2">{blocks}</div>;
}
