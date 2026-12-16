import { useEffect, useState } from 'react';
import { readSource, permalink } from '../services/publicSource';

const token = /(\/\/.*|#.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`|\b(?:async|await|return|export|import|from|def|class|const|let|var|function|for|while|if|else|elif|try|except|catch|throw|new|type|interface|extends|in|as|with|raise|pass|True|False|None|null|true|false|\d+)\b)/g;

function highlight(line) {
  return line.split(token).map((part, i) => {
    if (i % 2 === 0) return part;
    const kind = /^[#/]/.test(part) ? 'comment' : /^["'`]/.test(part) ? 'string' : 'keyword';
    return <span className={'syntax-' + kind} key={i}>{part}</span>;
  });
}

export default function SourceViewer({ project, path }) {
  const [content, setContent] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setContent(null);
    setError('');
    readSource(project, path, controller.signal).then((text) => {
      if (!controller.signal.aborted) setContent(text);
    }).catch((err) => {
      if (controller.signal.aborted) return;
      setError(err.name === 'Error' ? err.message : 'Could not load public source. Check your connection.');
    });
    return () => controller.abort();
  }, [project, path, attempt]);

  if (error) return (
    <div role="status" className="source-message">
      {error} <button type="button" onClick={() => setAttempt(attempt + 1)}>Retry</button>
      <a href={permalink(project, path)} target="_blank" rel="noopener noreferrer">Open on GitHub ↗</a>
    </div>
  );
  if (content === null) return <span role="status">Loading {path.split('/').pop()}…</span>;

  const lines = content.split('\n');
  return (
    <pre className="source-text" tabIndex={0} aria-label={path + ' read-only source'}>
      <code>{lines.map((line, i) => (
        <span className="source-line" key={i} data-number={i + 1}>{path.endsWith('.md') ? line : highlight(line)}{i < lines.length - 1 && '\n'}</span>
      ))}</code>
    </pre>
  );
}
