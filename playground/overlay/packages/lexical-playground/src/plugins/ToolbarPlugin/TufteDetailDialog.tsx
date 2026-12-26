import {isSafeURL} from '@lexical-tufte/document';
import {
  $createInlineImageNode,
  $insertNotePhrasing,
  canonicalBlockType,
  CONNECT_TUFTE_DOCUMENT_ASSET_COMMAND,
  FigureNode,
  InlineImageNode,
  ImageQuiltNode,
  INSERT_TUFTE_FIGURE_MARGINNOTE_COMMAND,
  NoteNode,
  SET_TUFTE_QUOTE_CITE_COMMAND,
  TufteQuoteNode,
} from '@lexical-tufte/lexical';
import {
  $addUpdateTag,
  $createNodeSelection,
  $getNodeByKey,
  $isElementNode,
  $setSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type LexicalNode,
  type NodeKey,
} from 'lexical';
import {useContext, useId, useState} from 'react';

import {TufteDocumentContext} from '../../context/TufteDocumentContext';
import type useModal from '../../hooks/useModal';
import {DialogActions} from '../../ui/Dialog';

type Detail =
  | 'note-image'
  | 'figure-note'
  | 'figure-image'
  | 'imagequilt'
  | 'quote-url';

const titles: Record<Detail, string> = {
  'note-image': 'Insert Note Image',
  'figure-note': 'Insert Figure Margin Note',
  'figure-image': 'Edit Figure Image',
  imagequilt: 'Edit ImageQuilt',
  'quote-url': 'Edit Quote Source URL',
};

export function openTufteDetail(
  editor: LexicalEditor,
  showModal: ReturnType<typeof useModal>[1],
  kind: Detail,
  target: LexicalNode,
) {
  const key = target.getKey();
  const initial =
    kind === 'quote-url' && target instanceof TufteQuoteNode
      ? (editor.read(() => target.getCite()) ?? '')
      : '';
  const image =
    (kind === 'figure-image' && target instanceof InlineImageNode) ||
    (kind === 'imagequilt' && target instanceof ImageQuiltNode)
      ? editor.getEditorState().read(() => target.getImageProperties())
      : undefined;
  const figureKey = image
    ? editor.getEditorState().read(() => target.getParent()?.getKey())
    : undefined;
  showModal(titles[kind], close => (
    <TufteDetailDialog
      editor={editor}
      kind={kind}
      targetKey={key}
      figureKey={figureKey}
      initial={image?.src ?? initial}
      image={image}
      close={close}
    />
  ));
}

function TufteDetailDialog({
  editor,
  kind,
  targetKey,
  figureKey,
  initial,
  image,
  close,
}: {
  editor: LexicalEditor;
  kind: Detail;
  targetKey: NodeKey;
  figureKey?: NodeKey;
  initial: string;
  image?:
    | ReturnType<InlineImageNode['getImageProperties']>
    | ReturnType<ImageQuiltNode['getImageProperties']>;
  close: () => void;
}) {
  const id = useId();
  const [input, setInput] = useState(initial);
  const [alt, setAlt] = useState(image?.alt ?? '');
  const [width, setWidth] = useState(image?.width?.toString() ?? '');
  const [height, setHeight] = useState(image?.height?.toString() ?? '');
  const [error, setError] = useState('');
  const [assetId, setAssetId] = useState('');
  const catalog = useContext(TufteDocumentContext);
  const imageAssets = image ? (catalog?.current.assets ?? []).filter(asset => asset.mimeType.startsWith('image/')) : [];
  const selectedAsset = imageAssets.find(asset => asset.id === assetId);
  const value = input.trim();
  const imageMode =
    kind === 'note-image' || kind === 'figure-image' || kind === 'imagequilt';
  const positivePixels = (input: string) =>
    /^\d+$/.test(input) &&
    Number.isSafeInteger(Number(input)) &&
    Number(input) > 0;
  const managed =
    image?.assetId !== undefined || image?.hostAsset !== undefined;
  const valid = assetId ? !!selectedAsset :
    kind === 'figure-note'
      ? value.length > 0 && value.length <= 2000
      : imageMode
        ? isSafeURL(value, 'image') &&
          (kind !== 'imagequilt' ||
            (positivePixels(width) && positivePixels(height)))
        : !value || isSafeURL(value, 'link');

  function apply() {
    editor.update(() => {
      const target = $getNodeByKey(targetKey);
      if (
        !valid ||
        !editor.isEditable() ||
        editor.isComposing() ||
        !target?.isAttached() ||
        (figureKey !== undefined && target.getParent()?.getKey() !== figureKey)
      ) {
        setError('The target changed. Select it again in the editor.');
        return;
      }

      if (assetId && image && figureKey) {
        editor.dispatchCommand(CONNECT_TUFTE_DOCUMENT_ASSET_COMMAND, {
          assetId,
          alt,
          expectedImage: JSON.stringify(image),
          figureKey,
          imageKey: targetKey,
          onResult(applied, message) {
            if (applied) close();
            else setError(message);
          },
        });
        return;
      }

      if (kind === 'note-image' && target instanceof NoteNode) {
        $addUpdateTag(HISTORY_PUSH_TAG);
        $insertNotePhrasing(target.selectEnd(), [
          $createInlineImageNode(value, alt),
        ]);
      } else if (
        kind === 'figure-image' &&
        target instanceof InlineImageNode &&
        target.getParent() instanceof FigureNode &&
        image &&
        JSON.stringify(target.getImageProperties()) === JSON.stringify(image)
      ) {
        const src = managed ? image.src : value;
        if (src !== image.src || alt !== image.alt) {
          $addUpdateTag(HISTORY_PUSH_TAG);
          target.setImageSource(src, alt);
        }
      } else if (
        kind === 'imagequilt' &&
        target instanceof ImageQuiltNode &&
        target.getParent() instanceof FigureNode &&
        image &&
        JSON.stringify(target.getImageProperties()) === JSON.stringify(image)
      ) {
        const src = managed ? image.src : value;
        const current = target.getImageProperties();
        const pixelWidth = managed ? current.width : Number(width);
        const pixelHeight = managed ? current.height : Number(height);
        if (
          src !== image.src ||
          alt !== image.alt ||
          pixelWidth !== image.width ||
          pixelHeight !== image.height
        ) {
          $addUpdateTag(HISTORY_PUSH_TAG);
          target.setImageProperties(src, alt, pixelWidth, pixelHeight);
        }
      } else if (kind === 'figure-note' && target instanceof FigureNode) {
        const nodeSelection = $createNodeSelection();
        nodeSelection.add(targetKey);
        $setSelection(nodeSelection);
        editor.dispatchCommand(INSERT_TUFTE_FIGURE_MARGINNOTE_COMMAND, {
          noteId: crypto.randomUUID(),
          text: value,
        });
      } else if (
        kind === 'quote-url' &&
        $isElementNode(target) &&
        canonicalBlockType(target.getType()) === 'quote'
      ) {
        target.selectStart();
        editor.dispatchCommand(SET_TUFTE_QUOTE_CITE_COMMAND, value || null);
      } else {
        setError('The target changed. Select it again in the editor.');
        return;
      }
      close();
    });
  }

  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        apply();
      }}>
      {imageAssets.length > 0 && (
        <label className="Input__wrapper">
          Document image asset
          <select value={assetId} onChange={event => { setAssetId(event.target.value); setError(''); }}>
            <option value="">Keep current source</option>
            {imageAssets.map(asset => (
              <option key={asset.id} value={asset.id}>
                {asset.id}{kind === 'imagequilt' && (!asset.width || !asset.height) ? ' (missing dimensions)' : ''}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="Input__wrapper" htmlFor={id}>
        {imageMode
          ? 'Image URL'
          : kind === 'figure-note'
            ? 'Note text'
            : 'Source URL (optional)'}
        <input
          className="Input__input"
          id={id}
          value={selectedAsset?.src ?? input}
          readOnly={managed || !!selectedAsset}
          onChange={event => setInput(event.target.value)}
          autoFocus
        />
      </label>
      {managed && (
        <p>
          The managed asset supplies the image URL
          {kind === 'imagequilt' ? ' and dimensions' : ''}.
        </p>
      )}
      {imageMode && (
        <label className="Input__wrapper" htmlFor={id + '-alt'}>
          Alt text
          <input
            className="Input__input"
            id={id + '-alt'}
            value={alt}
            onChange={event => setAlt(event.target.value)}
          />
        </label>
      )}
      {kind === 'imagequilt' && (
        <>
          <label className="Input__wrapper">
            Width (px)
            <input
              className="Input__input"
              inputMode="numeric"
              value={selectedAsset ? (selectedAsset.width?.toString() ?? '') : width}
              readOnly={managed || !!selectedAsset}
              onChange={event => setWidth(event.target.value)}
            />
          </label>
          <label className="Input__wrapper">
            Height (px)
            <input
              className="Input__input"
              inputMode="numeric"
              value={selectedAsset ? (selectedAsset.height?.toString() ?? '') : height}
              readOnly={managed || !!selectedAsset}
              onChange={event => setHeight(event.target.value)}
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <DialogActions>
        <button className="Button__root" type="submit" disabled={!valid}>
          {kind === 'quote-url' ||
          kind === 'figure-image' ||
          kind === 'imagequilt'
            ? 'Apply'
            : 'Insert'}
        </button>
      </DialogActions>
    </form>
  );
}
