import type {ToolbarIconName} from '@lexical-tufte/editor-react';
import {
  APPEND_TUFTE_ATTRIBUTION_COMMAND,
  APPEND_TUFTE_DEFINITION_PAIR_COMMAND,
  APPEND_TUFTE_EPIGRAPH_ITEM_COMMAND,
  APPEND_TUFTE_LIST_ITEM_COMMAND,
  APPEND_TUFTE_SECTION_CITE_COMMAND,
  INSERT_TUFTE_DEFINITION_LIST_COMMAND,
  INSERT_TUFTE_HORIZONTAL_RULE_COMMAND,
  INSERT_TUFTE_LIST_COMMAND,
  INSERT_TUFTE_NOTE_COMMAND,
  INSERT_TUFTE_QUOTATION_COMMAND,
  INSERT_TUFTE_SECTION_COMMAND,
  SET_TUFTE_BLOCK_COMMAND,
  SET_TUFTE_LIST_KIND_COMMAND,
  SET_TUFTE_NOTE_KIND_COMMAND,
  UNWRAP_TUFTE_SPAN_COMMAND,
  WRAP_TUFTE_SPAN_COMMAND,
} from '@lexical-tufte/lexical';
import {
  FORMAT_TEXT_COMMAND,
  IS_APPLE,
  REDO_COMMAND,
  UNDO_COMMAND,
  type LexicalCommand,
  type LexicalEditor,
} from 'lexical';

export type TufteAction = {
  title: string;
  icon: ToolbarIconName;
  preview?: string;
  shortcut?: 'B' | 'I' | 'U' | 'Z' | 'redo' | 'strike' | 'link' | 'clear';
};
type CommandAction = TufteAction & {run(editor: LexicalEditor): boolean};

function command<T>(
  command: LexicalCommand<T>,
  payload: T,
  action: TufteAction,
): CommandAction {
  return {...action, run: editor => editor.dispatchCommand(command, payload)};
}

export const tufteMenus = {
  document: {title: 'Document Elements', icon: 'section'},
  formatting: {title: 'Formatting & Layout', icon: 'highlight'},
  editing: {title: 'Editing', icon: 'edit'},
} satisfies Record<string, TufteAction>;

/** Shared presentation and command payloads. Targets stay with each menu. */
export const tufteActions = {
  title: {title: 'Document Title', icon: 'heading', preview: 'title'},
  subtitle: {title: 'Subtitle', icon: 'heading', preview: 'subtitle'},
  section: command(INSERT_TUFTE_SECTION_COMMAND, undefined, {title: 'Section', icon: 'section'}),
  paragraph: {title: 'Paragraph', icon: 'paragraph'},
  h2: {title: 'Section Heading (H2)', icon: 'heading', preview: 'h2'},
  h3: {title: 'Subheading (H3)', icon: 'heading', preview: 'h3'},
  divider: command(INSERT_TUFTE_HORIZONTAL_RULE_COMMAND, undefined, {title: 'Divider', icon: 'rule'}),
  fullwidth: {title: 'Full-width Block', icon: 'section'},
  bulletList: command(INSERT_TUFTE_LIST_COMMAND, 'bullet', {title: 'Bulleted List', icon: 'list'}),
  numberedList: command(INSERT_TUFTE_LIST_COMMAND, 'number', {title: 'Numbered List', icon: 'numbered'}),
  definitionList: command(INSERT_TUFTE_DEFINITION_LIST_COMMAND, undefined, {title: 'Definition List', icon: 'definition'}),
  listItem: command(APPEND_TUFTE_LIST_ITEM_COMMAND, undefined, {title: 'List Item', icon: 'list'}),
  definitionPair: command(APPEND_TUFTE_DEFINITION_PAIR_COMMAND, undefined, {title: 'Term and Definition', icon: 'definition'}),
  quote: command(INSERT_TUFTE_QUOTATION_COMMAND, 'quote', {title: 'Block Quote', icon: 'quote'}),
  epigraph: command(INSERT_TUFTE_QUOTATION_COMMAND, 'epigraph', {title: 'Epigraph', icon: 'epigraph'}),
  attribution: command(APPEND_TUFTE_ATTRIBUTION_COMMAND, undefined, {title: 'Quote Attribution', icon: 'attribution'}),
  sectionFooter: command(INSERT_TUFTE_QUOTATION_COMMAND, 'section-footer', {title: 'Section Footer', icon: 'attribution'}),
  quoteURL: {title: 'Quote Source URL', icon: 'link'},
  sectionCitation: command(APPEND_TUFTE_SECTION_CITE_COMMAND, undefined, {title: 'Section Citation', icon: 'attribution'}),
  epigraphQuote: command(APPEND_TUFTE_EPIGRAPH_ITEM_COMMAND, undefined, {title: 'Quote in Epigraph', icon: 'quote'}),
  sidenote: command(INSERT_TUFTE_NOTE_COMMAND, 'sidenote', {title: 'Sidenote', icon: 'sidenote'}),
  marginnote: command(INSERT_TUFTE_NOTE_COMMAND, 'marginnote', {title: 'Margin Note', icon: 'marginnote'}),
  toSidenote: command(SET_TUFTE_NOTE_KIND_COMMAND, 'sidenote', {title: 'Convert to Sidenote', icon: 'sidenote'}),
  toMarginnote: command(SET_TUFTE_NOTE_KIND_COMMAND, 'marginnote', {title: 'Convert to Margin Note', icon: 'marginnote'}),
  noteImage: {title: 'Note Image', icon: 'figure'},
  editNoteImage: {title: 'Edit Note Image', icon: 'figure'},
  figure: {title: 'Figure', icon: 'figure'},
  editFigure: {title: 'Edit Figure Image', icon: 'figure'},
  caption: {title: 'Figure Caption', icon: 'attribution'},
  quilt: {title: 'ImageQuilt', icon: 'figure'},
  editQuilt: {title: 'Edit ImageQuilt', icon: 'figure'},
  figureNote: {title: 'Figure Margin Note', icon: 'marginnote'},
  table: {title: 'Table', icon: 'table'},
  headerTable: {title: 'Table with Headers', icon: 'table'},
  editTable: {title: 'Edit Table Dimensions', icon: 'table'},
  video: {title: 'Video Embed', icon: 'video'},
  editVideo: {title: 'Edit Video Embed', icon: 'video'},
  link: {title: 'Link', icon: 'link', shortcut: 'link'},
  inlineCode: command(FORMAT_TEXT_COMMAND, 'code', {title: 'Inline Code', icon: 'code', preview: 'code'}),
  codeBlock: {title: 'Code Block', icon: 'code'},
  codeLanguage: {title: 'Edit Code Language', icon: 'code'},
  toParagraph: command(SET_TUFTE_BLOCK_COMMAND, 'paragraph', {title: 'To Paragraph', icon: 'paragraph'}),
  toH2: command(SET_TUFTE_BLOCK_COMMAND, 'h2', {title: 'To Section Heading (H2)', icon: 'heading'}),
  toH3: command(SET_TUFTE_BLOCK_COMMAND, 'h3', {title: 'To Subheading (H3)', icon: 'heading'}),
  toBullet: command(SET_TUFTE_LIST_KIND_COMMAND, 'bullet', {title: 'To Bulleted List', icon: 'list'}),
  toNumbered: command(SET_TUFTE_LIST_KIND_COMMAND, 'number', {title: 'To Numbered List', icon: 'numbered'}),
  anchor: {title: 'Edit Heading Anchor', icon: 'link'},
  clearFormatting: {title: 'Clear Text Formatting', icon: 'paragraph', shortcut: 'clear'},
  sans: command(WRAP_TUFTE_SPAN_COMMAND, 'sans', {title: 'Sans Serif', icon: 'paragraph', preview: 'sans'}),
  newthought: command(WRAP_TUFTE_SPAN_COMMAND, 'newthought', {title: 'New Thought', icon: 'heading', preview: 'newthought'}),
  numeral: command(WRAP_TUFTE_SPAN_COMMAND, 'numeral', {title: 'Old-style Numerals', icon: 'numbered', preview: 'numeral'}),
  danger: command(WRAP_TUFTE_SPAN_COMMAND, 'danger', {title: 'Danger', icon: 'highlight', preview: 'danger'}),
  removeStyle: command(UNWRAP_TUFTE_SPAN_COMMAND, undefined, {title: 'Remove Tufte Style', icon: 'paragraph'}),
  bodyWidth: {title: 'Body Width', icon: 'section'},
  fullWidth: {title: 'Full Width', icon: 'section'},
  scroll: {title: 'Horizontal Scroll', icon: 'table'},
  sansParagraph: {title: 'Sans Serif Paragraph', icon: 'paragraph'},
  defaultParagraph: {title: 'Default Paragraph Style', icon: 'paragraph'},
  removeNote: {title: 'Remove Note', icon: 'trash'},
  splitNote: {title: 'Split Note', icon: 'split'},
  mergeNote: {title: 'Merge with Next Note', icon: 'merge'},
  moveNoteUp: {title: 'Move Note Up', icon: 'up'},
  moveNoteDown: {title: 'Move Note Down', icon: 'down'},
  figureBody: {title: 'Figure: Body Width', icon: 'section'},
  figureFull: {title: 'Figure: Full Width', icon: 'section'},
  indentList: {title: 'Indent List Item', icon: 'indent'},
  outdentList: {title: 'Outdent List Item', icon: 'outdent'},
  unwrapList: {title: 'Convert List to Paragraphs', icon: 'paragraph'},
  moveDefinitionUp: {title: 'Move Definition Up', icon: 'up'},
  moveDefinitionDown: {title: 'Move Definition Down', icon: 'down'},
  removeDefinitionPair: {title: 'Remove Term and Definition', icon: 'trash'},
  removeDefinitionList: {title: 'Remove Definition List', icon: 'trash'},
  removeAttribution: {title: 'Remove Attribution', icon: 'trash'},
  moveQuoteUp: {title: 'Move Quote Up', icon: 'up'},
  moveQuoteDown: {title: 'Move Quote Down', icon: 'down'},
  splitSection: {title: 'Split Section Before Block', icon: 'split'},
  mergeSection: {title: 'Merge with Next Section', icon: 'merge'},
  wrapSection: {title: 'Wrap Body in Section', icon: 'section'},
  bold: command(FORMAT_TEXT_COMMAND, 'bold', {title: 'Bold', icon: 'bold', preview: 'bold', shortcut: 'B'}),
  italic: command(FORMAT_TEXT_COMMAND, 'italic', {title: 'Italic', icon: 'italic', preview: 'italic', shortcut: 'I'}),
  underline: command(FORMAT_TEXT_COMMAND, 'underline', {title: 'Underline', icon: 'underline', preview: 'underline', shortcut: 'U'}),
  strikethrough: command(FORMAT_TEXT_COMMAND, 'strikethrough', {title: 'Strikethrough', icon: 'strike', preview: 'strikethrough', shortcut: 'strike'}),
  superscript: command(FORMAT_TEXT_COMMAND, 'superscript', {title: 'Superscript', icon: 'superscript', preview: 'superscript'}),
  subscript: command(FORMAT_TEXT_COMMAND, 'subscript', {title: 'Subscript', icon: 'subscript', preview: 'subscript'}),
  highlight: command(FORMAT_TEXT_COMMAND, 'highlight', {title: 'Highlight', icon: 'highlight', preview: 'highlight'}),
  undo: command(UNDO_COMMAND, undefined, {title: 'Undo', icon: 'undo', shortcut: 'Z'}),
  redo: command(REDO_COMMAND, undefined, {title: 'Redo', icon: 'redo', shortcut: 'redo'}),
} satisfies Record<string, TufteAction>;

export function actionShortcut(action: TufteAction, apple = IS_APPLE) {
  if (!action.shortcut) return undefined;
  if (action.shortcut === 'redo') {
    return apple
      ? {title: '⌘⇧Z', aria: 'Meta+Shift+Z'}
      : {title: 'Ctrl+Y / Ctrl+Shift+Z', aria: 'Control+Y Control+Shift+Z'};
  }
  const key = action.shortcut === 'strike' ? 'X'
    : action.shortcut === 'link' ? 'K'
    : action.shortcut === 'clear' ? '\\'
    : action.shortcut;
  const shift = action.shortcut === 'strike';
  return apple
    ? {title: '⌘' + (shift ? '⇧' : '') + key, aria: 'Meta+' + (shift ? 'Shift+' : '') + key}
    : {title: 'Ctrl+' + (shift ? 'Shift+' : '') + key, aria: 'Control+' + (shift ? 'Shift+' : '') + key};
}
