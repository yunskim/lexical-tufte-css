import {
  canonicalizeDocument,
  DOCUMENT_LIMITS,
  migrateStoredDocument,
  validateDocument,
  type HeadingCodeRange,
  type TufteDocument,
  type TufteDocumentV2,
} from '@lexical-tufte/document';
import {exportCanonicalEditorState} from '@lexical-tufte/lexical';
import {IS_CODE, type EditorState, type SerializedLexicalNode} from 'lexical';

const headingDefaults = {
  direction: null,
  format: '',
  indent: 0,
  textStyle: '',
};

const textDefaults = {detail: 0, mode: 'normal', style: ''};

function hasOnlyFields(
  node: SerializedLexicalNode,
  fields: string[],
  defaults: Record<string, unknown>,
): boolean {
  return Object.entries(node).every(
    ([key, value]) => fields.includes(key) || defaults[key] === value,
  );
}

function readHeading(node: SerializedLexicalNode) {
  const heading = node as SerializedLexicalNode & {
    children: (SerializedLexicalNode & {text?: string; format?: number})[];
    textFormat?: number;
    kind?: 'title' | 'subtitle';
    id?: string;
  };
  if (
    !hasOnlyFields(
      heading,
      ['type', 'version', 'kind', 'id', 'children', 'textFormat'],
      headingDefaults,
    ) ||
    (heading.textFormat !== undefined &&
      ![0, IS_CODE].includes(heading.textFormat)) ||
    heading.children.some(
      child =>
        child.type !== 'text' ||
        child.version !== 1 ||
        typeof child.text !== 'string' ||
        (child.format !== undefined && ![0, IS_CODE].includes(child.format)) ||
        !hasOnlyFields(
          child,
          ['type', 'version', 'text', 'format'],
          textDefaults,
        ),
    )
  ) {
    throw new Error(
      'Document titles and subtitles support plain text and inline code.',
    );
  }
  let text = '';
  const code: HeadingCodeRange[] = [];
  for (const child of heading.children) {
    const start = text.length;
    text += child.text;
    if (child.format !== IS_CODE || text.length === start) continue;
    const last = code.at(-1);
    if (last?.end === start) last.end = text.length;
    else code.push({start, end: text.length});
  }
  return {kind: heading.kind ?? 'title', id: heading.id, text, code};
}

export function checkedPlaygroundDocument(input: unknown): TufteDocument {
  return requireDocument(validateDocument(input));
}

function readPlaygroundJSON(source: string): {
  document: TufteDocument;
  schemaVersion: 1 | 2;
} {
  if (source.length > DOCUMENT_LIMITS.jsonCharacters) {
    throw new Error('INVALID_JSON · $ · JSON input exceeds allowed size.');
  }
  let input: unknown;
  try {
    input = JSON.parse(source);
  } catch {
    throw new Error('INVALID_JSON · $ · Invalid JSON document.');
  }
  const migrated = migrateStoredDocument(input);
  if (!migrated.ok) {
    const {code, path, message} = migrated.diagnostics[0];
    throw new Error(code + ' · ' + path + ' · ' + message);
  }
  const {editorFormat: _editorFormat, ...content} = migrated.document;
  return {
    document: {...content, schemaVersion: 1},
    schemaVersion: migrated.from.schemaVersion,
  };
}

export async function readPlaygroundJSONFile(file: File) {
  // Each UTF-16 code unit occupies at most three UTF-8 bytes. Allow a BOM.
  if (file.size > DOCUMENT_LIMITS.jsonCharacters * 3 + 3) {
    throw new Error('INVALID_JSON · $ · JSON input exceeds allowed size.');
  }
  const bytes = await file.arrayBuffer();
  let source: string;
  try {
    source = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  } catch {
    throw new Error('INVALID_JSON · $ · JSON file must contain valid UTF-8.');
  }
  return readPlaygroundJSON(source);
}

export function playgroundStoredDocument(
  document: TufteDocument,
  schemaVersion: 1 | 2,
): TufteDocument | TufteDocumentV2 {
  if (schemaVersion === 1) return document;
  return {
    ...document,
    schemaVersion: 2,
    editorFormat: {engine: 'lexical', formatVersion: 1},
  };
}

function requireDocument(
  result: ReturnType<typeof validateDocument>,
): TufteDocument {
  if (!result.ok) {
    const {path, message} = result.diagnostics[0];
    throw new Error(path + ' · ' + message);
  }
  return result.document;
}

export function snapshotPlaygroundDocument(
  state: EditorState,
  {id, locale, assets}: TufteDocument,
): TufteDocument {
  const {root} = exportCanonicalEditorState(state);
  const [first, second] = root.children;
  if (first?.type !== 'document-heading') {
    throw new Error('문서 맨 앞에 제목이 필요합니다.');
  }
  const title = readHeading(first);
  const subtitle =
    second?.type === 'document-heading' ? readHeading(second) : undefined;
  const blocks = root.children.slice(subtitle ? 2 : 1);
  if (
    title.kind !== 'title' ||
    (subtitle && (subtitle.kind !== 'subtitle' || subtitle.id)) ||
    blocks.some(node => node.type === 'document-heading')
  ) {
    throw new Error(
      '제목과 부제목은 각각 한 번, 본문 앞에 순서대로 배치해 주세요.',
    );
  }
  return checkedPlaygroundDocument({
    schemaVersion: 1,
    id,
    locale,
    assets,
    title: title.text,
    ...(title.code.length ? {titleCode: title.code} : {}),
    ...(title.id ? {titleId: title.id} : {}),
    ...(subtitle ? {subtitle: subtitle.text} : {}),
    ...(subtitle?.code.length ? {subtitleCode: subtitle.code} : {}),
    lexicalState: {root: {...root, children: blocks}},
  });
}

export function sameDocument(
  left: TufteDocument,
  right: TufteDocument,
): boolean {
  const a = canonicalizeDocument(left);
  const b = canonicalizeDocument(right);
  return a.ok && b.ok && a.value === b.value;
}
