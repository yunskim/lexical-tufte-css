import {DOCUMENT_LIMITS, isEmbedURL, isSafeURL} from '@lexical-tufte/document';
import {
  $createCaptionNode,
  $createEmbedNode,
  $createFigureNode,
  $createInlineImageNode,
  $createImageQuiltNode,
  $createTableLayoutNode,
  $getContainingNote,
  SectionNode,
  EmbedNode,
  type SerializedEmbed,
  type TableLayout,
} from '@lexical-tufte/lexical';
import {$createTableNodeWithDimensions} from '@lexical/table';
import {
  $addUpdateTag,
  $createTextNode,
  $createNodeSelection,
  $setSelection,
  $findMatchingParent,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
} from 'lexical';
import {useContext, useId, useState} from 'react';

import {TufteDocumentContext} from '../../context/TufteDocumentContext';
import {useFigureUpload} from './useFigureUpload';
import type useModal from '../../hooks/useModal';
import '../../ui/Input.css';
import '../../ui/Button.css';
import {DialogActions} from '../../ui/Dialog';

const titles = {
  figure: 'Insert Figure',
  table: 'Insert Table',
  video: 'Insert Video Embed',
  imagequilt: 'Insert ImageQuilt',
};

type InsertKind = keyof typeof titles;

type Placement = {
  blockKey: string;
  insertBefore?: boolean;
  $prepare?: (block: LexicalNode) => boolean;
};

function parseVideo(value: string) {
  if (isEmbedURL(value, 'vimeo'))
    return {provider: 'vimeo', src: value} as const;
  if (!/^https:\/\//i.test(value) || !isSafeURL(value, 'link')) return null;
  const url = new URL(value);
  if (url.port) return null;

  let id: string | null = null;
  if (url.hostname === 'youtu.be') {
    id = url.pathname.slice(1);
  } else if (
    ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)
  ) {
    id =
      url.pathname === '/watch'
        ? url.searchParams.get('v')
        : (/^\/(?:embed|shorts)\/([^/]+)$/.exec(url.pathname)?.[1] ?? null);
  } else if (url.hostname === 'www.youtube-nocookie.com') {
    id = /^\/embed\/([^/]+)$/.exec(url.pathname)?.[1] ?? null;
  }
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  return {
    provider: 'youtube',
    src: `https://www.youtube-nocookie.com/embed/${id}`,
  } as const;
}

export function openTufteInsertDialog(
  editor: LexicalEditor,
  showModal: ReturnType<typeof useModal>[1],
  kind: InsertKind,
  withHeaders = false,
  placement?: Placement,
) {
  const blockKey = placement?.blockKey ?? editor.read('force-commit', () => {
    const selection = $getSelection();
    if (
      !$isRangeSelection(selection) ||
      !selection.isCollapsed() ||
      editor.isComposing()
    )
      return null;
    const anchor = selection.anchor.getNode();
    if ($getContainingNote(anchor)) return null;
    return (
      $findMatchingParent(anchor, node => {
        const parent = node.getParent();
        return (
          parent instanceof SectionNode &&
          parent.getParent()?.getType() === 'root'
        );
      })?.getKey() ?? null
    );
  });
  showModal(titles[kind], close =>
    blockKey === null ? (
      <p role="status">Place the cursor in a section to insert this element.</p>
    ) : (
      <TufteInsertDialog
        editor={editor}
        blockKey={blockKey}
        kind={kind}
        withHeaders={withHeaders}
        placement={placement}
        close={close}
      />
    ),
  );
}

export function openEditVideo(
  editor: LexicalEditor,
  showModal: ReturnType<typeof useModal>[1],
  blockKey: string,
  snapshot: SerializedEmbed,
) {
  showModal('Edit Video Embed', close => (
    <TufteInsertDialog
      editor={editor}
      kind="video"
      blockKey={blockKey}
      withHeaders={false}
      existingVideo={snapshot}
      close={close}
    />
  ));
}

const ratios = ['16:9', '4:3', '1:1', '21:9'];
function aspect(value: string): number {
  const [horizontal, vertical] = value.split(':').map(Number);
  return horizontal / vertical;
}

function TufteInsertDialog({
  editor,
  blockKey,
  kind,
  withHeaders,
  existingVideo,
  placement,
  close,
}: {
  editor: LexicalEditor;
  blockKey: string;
  kind: InsertKind;
  withHeaders: boolean;
  existingVideo?: SerializedEmbed;
  placement?: Placement;
  close: () => void;
}) {
  const id = useId();
  const catalog = useContext(TufteDocumentContext);
  const upload = useFigureUpload();
  const image = kind === 'figure' || kind === 'imagequilt';
  const [decorative, setDecorative] = useState(false);
  const [source, setSource] = useState(existingVideo?.src ?? '');
  const [description, setDescription] = useState(existingVideo?.title ?? '');
  const [caption, setCaption] = useState('');
  const [rows, setRows] = useState('3');
  const [columns, setColumns] = useState('3');
  const [headerRow, setHeaderRow] = useState(withHeaders);
  const [headerColumn, setHeaderColumn] = useState(false);
  const [wrapper, setWrapper] = useState<'figure' | 'div'>(
    existingVideo?.wrapper ?? 'figure',
  );
  const initialRatio = existingVideo
    ? (ratios.find(value => aspect(value) === existingVideo.aspectRatio) ??
      existingVideo.aspectRatio + ':1')
    : '16:9';
  const [ratio, setRatio] = useState(initialRatio);
  const [layout, setLayout] = useState<TableLayout>(
    existingVideo?.width ?? 'body',
  );
  const [imageWidth, setImageWidth] = useState('');
  const [imageHeight, setImageHeight] = useState('');
  const [error, setError] = useState('');
  const url = upload.asset?.src ?? source.trim();
  const alt = decorative ? '' : description.trim();
  const video = kind === 'video' ? parseVideo(url) : null;
  const valid =
    kind === 'table'
      ? [rows, columns].every(
          value =>
            /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 20,
        )
      : kind === 'video'
        ? video !== null && description.trim().length <= 1000
        : isSafeURL(url, 'image') &&
          (decorative || alt.length > 0) &&
          (!upload.file || upload.asset !== undefined) &&
          caption.trim().length <= 2000 &&
          (kind !== 'imagequilt' ||
            [imageWidth, imageHeight].every(
              value =>
                /^\d+$/.test(value) &&
                Number.isSafeInteger(Number(value)) &&
                Number(value) > 0,
            ));

  function insert() {
    if (!valid) return;
    editor.update(() => {
      const block = $getNodeByKey(blockKey);
      const section = block?.getParent();
      if (
        !editor.isEditable() ||
        editor.isComposing() ||
        !block?.isAttached() ||
        !(section instanceof SectionNode) ||
        section.getParent()?.getType() !== 'root'
      ) {
        setError(
          'The insertion point changed. Close the dialog and select a block again.',
        );
        return;
      }
      if (
        existingVideo &&
        (!(block instanceof EmbedNode) ||
          JSON.stringify(block.exportJSON()) !== JSON.stringify(existingVideo))
      ) {
        setError('The video changed. Select it again in the editor.');
        return;
      }
      const stored = upload.asset;
      const existing = stored && catalog?.current.assets.find(asset => asset.id === stored.id);
      if (stored && (!catalog || (existing && (existing.src !== stored.src || existing.sha256 !== stored.sha256)))) {
        setError('The stored image conflicts with an existing document asset.');
        return;
      }
      if (stored && catalog && !existing && catalog.current.assets.length >= DOCUMENT_LIMITS.assets) {
        setError('This document has reached its asset limit.');
        return;
      }
      if (placement?.$prepare && !placement.$prepare(block)) {
        setError('The insertion point changed. Select the block again.');
        return;
      }
      const place = (node: LexicalNode) =>
        placement?.insertBefore ? block.insertBefore(node) : block.insertAfter(node);
      const width = layout === 'fullwidth' ? 'fullwidth' : 'body';
      $addUpdateTag(HISTORY_PUSH_TAG);
      if (kind === 'figure' || kind === 'imagequilt') {
        const figure = $createFigureNode(width).append(
          kind === 'figure'
            ? $createInlineImageNode(url, alt, stored?.id)
            : $createImageQuiltNode(
                url,
                alt,
                stored?.id,
                Number(imageWidth),
                Number(imageHeight),
              ),
        );
        const captionText = caption.trim();
        if (captionText)
          figure.append(
            $createCaptionNode().append($createTextNode(captionText)),
          );
        place(figure);
        if (catalog && stored && !existing) {
          catalog.current = {...catalog.current, assets: [...catalog.current.assets, stored]};
        }
        figure.selectEnd();
      } else if (kind === 'table') {
        const table = $createTableNodeWithDimensions(
          Number(rows),
          Number(columns),
          {rows: headerRow, columns: headerColumn},
        );
        place($createTableLayoutNode(layout).append(table));
        table.selectStart();
      } else if (video) {
        const title =
          description.trim() ||
          (video.provider === 'youtube' ? 'YouTube Video' : 'Vimeo Video');
        const aspectRatio = aspect(ratio);
        const embed = $createEmbedNode(
          video.provider,
          video.src,
          title,
          wrapper,
          width,
          aspectRatio,
          existingVideo?.aspectRatio === aspectRatio
            ? existingVideo.layout
            : ratio === '16:9'
              ? 'tufte'
              : undefined,
        );
        if (existingVideo) block.replace(embed);
        else place(embed);
        const selection = $createNodeSelection();
        selection.add(embed.getKey());
        $setSelection(selection);
      }
      close();
    });
  }

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        insert();
      }}>
      {kind === 'table' ? (
        <>
          <label className="Input__wrapper" htmlFor={id + '-rows'}>
            Rows{' '}
            <input
              className="Input__input"
              id={id + '-rows'}
              type="number"
              min="1"
              max="20"
              value={rows}
              onChange={event => setRows(event.target.value)}
              autoFocus
            />
          </label>
          <label className="Input__wrapper" htmlFor={id + '-columns'}>
            Columns{' '}
            <input
              className="Input__input"
              id={id + '-columns'}
              type="number"
              min="1"
              max="20"
              value={columns}
              onChange={event => setColumns(event.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={headerRow}
              onChange={event => setHeaderRow(event.target.checked)}
            />{' '}
            Header row
          </label>
          <label>
            <input
              type="checkbox"
              checked={headerColumn}
              onChange={event => setHeaderColumn(event.target.checked)}
            />{' '}
            Header column
          </label>
        </>
      ) : (
        <>
          <label className="Input__wrapper" htmlFor={id + '-url'}>
            {kind === 'video' ? 'YouTube or Vimeo embed URL' : 'Image URL'}
            <input
              className="Input__input"
              id={id + '-url'}
              value={source}
              onChange={event => setSource(event.target.value)}
              disabled={image && upload.file !== undefined}
              autoFocus
            />
          </label>
          <label className="Input__wrapper" htmlFor={id + '-description'}>
            {kind === 'video' ? 'Video title (optional)' : 'Alt text'}
            <input
              className="Input__input"
              id={id + '-description'}
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={image && decorative}
            />
          </label>
        </>
      )}
      {image && (
        <label>
          <input type="checkbox" checked={decorative} onChange={event => setDecorative(event.target.checked)} />
          {' '}Decorative image
        </label>
      )}
      {image && catalog && ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname) && (
        <fieldset>
          <legend>Upload Image</legend>
          <label>
            Image file{' '}
            <input id={id + '-file'} type="file" accept="image/png,image/jpeg,image/gif,image/webp"
              onChange={event => upload.choose(event.target.files?.[0])} />
          </label>
          {upload.preview && <img src={upload.preview} alt="" className="tufte-upload-preview" />}
          {upload.file && upload.progress === undefined && !upload.asset && (
            <button type="button" onClick={() => void upload.upload()}>
              {upload.notice ? 'Retry Upload' : 'Upload File'}
            </button>
          )}
          {upload.progress !== undefined && (
            <>
              <progress aria-label="Upload progress" value={upload.progress} max={100} />
              <button type="button" onClick={upload.cancel}>Cancel Upload</button>
            </>
          )}
          {upload.file && (
            <button type="button" onClick={() => {
              const input = document.getElementById(id + '-file');
              if (input instanceof HTMLInputElement) input.value = '';
              upload.choose();
            }}>Use Image URL</button>
          )}
          <span aria-live="polite" className="tufte-upload-notice">{upload.notice}</span>
        </fieldset>
      )}
      {kind === 'imagequilt' && (
        <>
          <label className="Input__wrapper" htmlFor={id + '-image-width'}>
            Width (px)
            <input
              id={id + '-image-width'}
              className="Input__input"
              type="number"
              min="1"
              value={imageWidth}
              onChange={event => setImageWidth(event.target.value)}
            />
          </label>
          <label className="Input__wrapper" htmlFor={id + '-image-height'}>
            Height (px)
            <input
              id={id + '-image-height'}
              className="Input__input"
              type="number"
              min="1"
              value={imageHeight}
              onChange={event => setImageHeight(event.target.value)}
            />
          </label>
        </>
      )}
      {(kind === 'figure' || kind === 'imagequilt') && (
        <label className="Input__wrapper" htmlFor={id + '-caption'}>
          Caption (optional)
          <input
            className="Input__input"
            id={id + '-caption'}
            value={caption}
            onChange={event => setCaption(event.target.value)}
          />
        </label>
      )}
      {kind === 'video' && (
        <>
          <label className="Input__wrapper" htmlFor={id + '-wrapper'}>
            Embed wrapper
            <select
              id={id + '-wrapper'}
              className="Input__input"
              value={wrapper}
              onChange={event =>
                setWrapper(event.target.value === 'div' ? 'div' : 'figure')
              }>
              <option value="figure">Figure</option>
              <option value="div">Div</option>
            </select>
          </label>
          <label className="Input__wrapper" htmlFor={id + '-ratio'}>
            Aspect ratio
            <select
              id={id + '-ratio'}
              className="Input__input"
              value={ratio}
              onChange={event => setRatio(event.target.value)}>
              {(ratios.includes(initialRatio)
                ? ratios
                : [...ratios, initialRatio]
              ).map(option => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </>
      )}
      <label className="Input__wrapper" htmlFor={id + '-layout'}>
        Layout
        <select
          className="Input__input"
          id={id + '-layout'}
          value={layout}
          onChange={event => setLayout(event.target.value as TableLayout)}>
          <option value="body">Body width</option>
          <option value="fullwidth">Full width</option>
          {kind === 'table' && (
            <option value="scroll">Horizontal scroll</option>
          )}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <DialogActions>
        <button className="Button__root" type="submit" disabled={!valid}>
          {existingVideo ? 'Apply' : 'Insert'}
        </button>
      </DialogActions>
    </form>
  );
}
