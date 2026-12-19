import type { ReactNode } from 'react';

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>;
    return <span key={`${keyPrefix}-${i}`}>{part}</span>;
  });
}

export default function GuideBody({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];

  function flushList() {
    if (list.length) {
      const items = list;
      list = [];
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="guide-list">
          {items.map((item, i) => <li key={i}>{inline(item, `li-${blocks.length}-${i}`)}</li>)}
        </ul>,
      );
    }
  }
  function flushPara() {
    if (para.length) {
      const text = para.join(' ');
      para = [];
      blocks.push(<p key={`p-${blocks.length}`}>{inline(text, `p-${blocks.length}`)}</p>);
    }
  }

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushList();
      flushPara();
      continue;
    }
    if (line.startsWith('## ')) {
      flushList();
      flushPara();
      blocks.push(<h2 key={`h-${blocks.length}`}>{line.slice(3)}</h2>);
    } else if (line.startsWith('- ')) {
      flushPara();
      list.push(line.slice(2));
    } else if (/^\d+\.\s/.test(line)) {
      flushPara();
      flushList();
      blocks.push(<p key={`n-${blocks.length}`} className="guide-step">{inline(line, `n-${blocks.length}`)}</p>);
    } else {
      flushList();
      para.push(line);
    }
  }
  flushList();
  flushPara();
  return <div className="guide-body">{blocks}</div>;
}
