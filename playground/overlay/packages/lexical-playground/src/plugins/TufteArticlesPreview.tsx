import type {TufteDocument} from '@lexical-tufte/document';
import {renderArticles} from '@lexical-tufte/render';
import {useMemo, useRef, useState} from 'react';
import koreanFontCSS from 'tufte-korean-font-css?raw';
import publicationCSS from 'tufte-publication-css?raw';
import upstreamCSS from 'tufte-upstream-css?raw';

import {readPlaygroundJSONFile} from './tufteDocumentIO';

// Keep the same rules as the published stylesheet. The sandboxed srcdoc
// preview uses inline CSS with explicit asset paths.
const styles = [
  upstreamCSS.replaceAll('url("et-book/', 'url("/tufte-sample/et-book/'),
  koreanFontCSS.replaceAll('url("./', 'url("/tufte-sample/fonts/'),
  publicationCSS.replace('@import url("./fonts/fonts.css");', ''),
].join('\n');

export default function TufteArticlesPreview({
  current,
  exportHTML,
}: {
  current: TufteDocument;
  exportHTML: (html: string) => void;
}) {
  const [documents, setDocuments] = useState<TufteDocument[]>([]);
  const [error, setError] = useState('');
  const fileRequest = useRef(0);
  const preview = useMemo(
    // Fragment-only links otherwise resolve against the iframe's embedding page.
    () =>
      renderArticles([current, ...documents], {
        localFragmentBase: 'about:srcdoc',
      }),
    [current, documents],
  );

  async function open(files: File[]) {
    const request = ++fileRequest.current;
    try {
      const next = await Promise.all(
        files.map(async file => {
          try {
            return (await readPlaygroundJSONFile(file)).document;
          } catch (problem) {
            throw new Error(
              file.name +
                ' · ' +
                (problem instanceof Error ? problem.message : String(problem)),
            );
          }
        }),
      );
      if (request !== fileRequest.current) return;
      setDocuments(next);
      setError('');
    } catch (problem) {
      if (request === fileRequest.current)
        setError(problem instanceof Error ? problem.message : String(problem));
    }
  }

  return (
    <div className="tufte-articles-preview">
      <div className="tufte-playground-actions">
        <label>
          Additional JSON articles
          <input
            type="file"
            multiple
            accept=".json,application/json"
            onClick={() => {
              fileRequest.current++;
            }}
            onChange={event => {
              const files = Array.from(event.currentTarget.files ?? []);
              event.currentTarget.value = '';
              if (files.length) void open(files);
            }}
          />
        </label>
        {documents.length > 0 && (
          <button
            type="button"
            onClick={() => {
              fileRequest.current++;
              setDocuments([]);
              setError('');
            }}>
            Clear Additional Articles
          </button>
        )}
        <button
          type="button"
          disabled={!preview.ok}
          onClick={() => {
            const result = renderArticles([current, ...documents]);
            if (result.ok) exportHTML(result.html);
          }}>
          Export Articles HTML
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {preview.ok ? (
        <iframe
          title="Article preview"
          sandbox="allow-same-origin"
          srcDoc={
            '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
            styles +
            '</style>' +
            preview.html
          }
        />
      ) : (
        <p role="alert">
          {preview.diagnostics[0]?.path} · {preview.diagnostics[0]?.message}
        </p>
      )}
    </div>
  );
}
