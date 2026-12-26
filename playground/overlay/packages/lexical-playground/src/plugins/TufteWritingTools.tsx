import {$getRoot, type LexicalEditor} from 'lexical';
import {useEffect, useState} from 'react';

import {actionShortcut, tufteActions as actions} from './tufteActions';

export function DocumentOutline({editor, close}: {editor: LexicalEditor; close: () => void}) {
  // Read only the current editor, never a preview, the tree viewer or menu labels.
  const headings = Array.from(editor.getRootElement()?.querySelectorAll<HTMLElement>(
    ':scope > h1, :scope > section > h2, :scope > section > h3',
  ) ?? []);
  return (
    <nav aria-label="Document outline" className="tufte-outline">
      {!headings.length && <p>Add a title or section heading to navigate here.</p>}
      {headings.map((node, index) => (
        <button
          key={index}
          type="button"
          data-level={node.tagName}
          onClick={() => {
            close();
            requestAnimationFrame(() => {
              if (!editor.getRootElement()?.contains(node)) return;
              editor.getRootElement()?.focus({preventScroll: true});
              window.getSelection()?.collapse(node, 0);
              node.scrollIntoView({block: 'center'});
            });
          }}>
          {node.textContent?.trim() || 'Untitled heading'}
        </button>
      ))}
    </nav>
  );
}

export function ShortcutHelp() {
  return (
    <dl className="tufte-key-help">
      {[actions.undo, actions.redo, actions.bold, actions.italic, actions.link,
        actions.find, actions.clearFormatting].map(action => (
        <div key={action.title}>
          <dt>{action.title}</dt><dd><kbd>{actionShortcut(action)?.title}</kbd></dd>
        </div>
      ))}
      <div><dt>Move through toolbar</dt><dd><kbd>← →</kbd></dd></div>
      <div><dt>Close menu</dt><dd><kbd>Esc</kbd></dd></div>
    </dl>
  );
}

export function DocumentCount({editor}: {editor: LexicalEditor}) {
  const [count, setCount] = useState('');
  useEffect(() => {
    let timer: number;
    function schedule(text: string) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const words = text.match(/\S+/gu)?.length ?? 0;
        const characters = Array.from(text.replace(/\s/gu, '')).length;
        setCount(words.toLocaleString() + ' words · ' + characters.toLocaleString() + ' characters');
      }, 350);
    }
    editor.read(() => schedule($getRoot().getTextContent()));
    const remove = editor.registerTextContentListener(schedule);
    return () => {remove(); window.clearTimeout(timer);};
  }, [editor]);
  return <span className="tufte-count" title="Includes headings and notes. Characters exclude whitespace.">{count}</span>;
}
