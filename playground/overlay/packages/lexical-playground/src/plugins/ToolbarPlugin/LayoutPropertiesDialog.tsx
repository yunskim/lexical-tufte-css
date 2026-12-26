import {TableLayoutNode, TufteCodeNode} from '@lexical-tufte/lexical';
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  type TableCellNode,
} from '@lexical/table';
import {
  $addUpdateTag,
  $getNodeByKey,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
} from 'lexical';
import {useId, useState} from 'react';

import type useModal from '../../hooks/useModal';
import {DialogActions} from '../../ui/Dialog';

type Modal = ReturnType<typeof useModal>[1];

function PropertyForm({
  fields,
  valid,
  apply,
  error,
}: {
  fields: readonly {
    label: string;
    value: string;
    set: (value: string) => void;
  }[];
  valid: boolean;
  apply: () => void;
  error: string;
}) {
  const id = useId();
  return (
    <form
      onSubmit={event => {
        event.preventDefault();
        if (valid) apply();
      }}>
      {fields.map(({label, value, set}, index) => (
        <label className="Input__wrapper" htmlFor={id + index} key={label}>
          {label}
          <input
            className="Input__input"
            id={id + index}
            value={value}
            onChange={event => set(event.target.value)}
            autoFocus={index === 0}
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <DialogActions>
        <button className="Button__root" type="submit" disabled={!valid}>
          Apply
        </button>
      </DialogActions>
    </form>
  );
}

export function openCodeLanguage(
  editor: LexicalEditor,
  showModal: Modal,
  block: TufteCodeNode,
) {
  const initial = editor.read(() => block.getLanguage());
  const key = block.getKey();
  showModal('Edit Code Language', close => (
    <CodeLanguageForm
      initial={initial ?? ''}
      apply={(value, fail) => {
        editor.update(() => {
          const node = $getNodeByKey(key);
          if (
            !(node instanceof TufteCodeNode) ||
            !node.isAttached() ||
            !editor.isEditable() ||
            editor.isComposing() ||
            node.getLanguage() !== initial
          ) {
            fail('The code block changed. Select it again.');
            return;
          }
          if ((value || null) !== initial) {
            $addUpdateTag(HISTORY_PUSH_TAG);
            node.setLanguage(value || null);
          }
          close();
        });
      }}
    />
  ));
}

function CodeLanguageForm({
  initial,
  apply,
}: {
  initial: string;
  apply: (value: string, fail: (error: string) => void) => void;
}) {
  const [language, setLanguage] = useState(initial);
  const [error, setError] = useState('');
  const value = language.trim();
  return (
    <PropertyForm
      fields={[
        {label: 'Language (optional)', value: language, set: setLanguage},
      ]}
      valid={!value || /^[A-Za-z0-9_+-]{1,64}$/.test(value)}
      apply={() => apply(value, setError)}
      error={error}
    />
  );
}

function $tableSnapshot(cell: TableCellNode) {
  const row = cell.getParent();
  const table = row?.getParent();
  if (!$isTableRowNode(row) || !$isTableNode(table)) return null;
  const layout = table.getParent();
  return {
    layoutKey: layout instanceof TableLayoutNode ? layout.getKey() : null,
    caption: layout instanceof TableLayoutNode ? layout.getCaption() ?? '' : '',
    tableKey: table.getKey(),
    rowKey: row.getKey(),
    columns: table.getColumnCount(),
    widths: table.getColWidths()?.join(', ') ?? '',
    rowHeight: row.getHeight()?.toString() ?? '',
    cellWidth: cell.getWidth()?.toString() ?? '',
  };
}

function positiveInteger(value: string): boolean {
  return (
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}

export function openTableDimensions(
  editor: LexicalEditor,
  showModal: Modal,
  cell: TableCellNode,
) {
  const initial = editor.read(() => $tableSnapshot(cell));
  if (!initial) return;
  const key = cell.getKey();
  showModal('Edit Table Dimensions', close => (
    <TableDimensionsForm
      initial={initial}
      apply={(widths, rowHeight, cellWidth, caption, fail) => {
        editor.update(() => {
          const node = $getNodeByKey(key);
          const snapshot =
            $isTableCellNode(node) && node.isAttached()
              ? $tableSnapshot(node)
              : null;
          const row = $getNodeByKey(initial.rowKey);
          const table = $getNodeByKey(initial.tableKey);
          if (
            !editor.isEditable() ||
            editor.isComposing() ||
            !$isTableCellNode(node) ||
            !$isTableRowNode(row) ||
            !$isTableNode(table) ||
            JSON.stringify(snapshot) !== JSON.stringify(initial)
          ) {
            fail('The table changed. Select the cell again.');
            return;
          }
          $addUpdateTag(HISTORY_PUSH_TAG);
          const layout = table.getParent();
          if (layout instanceof TableLayoutNode) layout.setCaption(caption);
          table.setColWidths(widths);
          row.setHeight(rowHeight);
          node.setWidth(cellWidth);
          close();
        });
      }}
    />
  ));
}

function TableDimensionsForm({
  initial,
  apply,
}: {
  initial: NonNullable<ReturnType<typeof $tableSnapshot>>;
  apply: (
    widths: number[] | undefined,
    rowHeight: number | undefined,
    cellWidth: number | undefined,
    caption: string | undefined,
    fail: (error: string) => void,
  ) => void;
}) {
  const [widths, setWidths] = useState(initial.widths);
  const [rowHeight, setRowHeight] = useState(initial.rowHeight);
  const [cellWidth, setCellWidth] = useState(initial.cellWidth);
  const [caption, setCaption] = useState(initial.caption);
  const [error, setError] = useState('');
  const columns = widths.trim()
    ? widths.split(',').map(value => value.trim())
    : [];
  const valid =
    (!columns.length ||
      (columns.length === initial.columns && columns.every(positiveInteger))) &&
    (!rowHeight.trim() || positiveInteger(rowHeight.trim())) &&
    (!cellWidth.trim() || positiveInteger(cellWidth.trim())) &&
    caption.trim().length <= 200;
  return (
    <PropertyForm
      fields={[
        {
          label: 'Column widths (px, comma-separated)',
          value: widths,
          set: setWidths,
        },
        {label: 'Row height (px)', value: rowHeight, set: setRowHeight},
        {label: 'Cell width (px)', value: cellWidth, set: setCellWidth},
        ...(initial.layoutKey ? [{label: 'Table caption (optional)', value: caption, set: setCaption}] : []),
      ]}
      valid={valid}
      apply={() =>
        apply(
          columns.length ? columns.map(Number) : undefined,
          rowHeight.trim() ? Number(rowHeight) : undefined,
          cellWidth.trim() ? Number(cellWidth) : undefined,
          caption.trim() || undefined,
          setError,
        )
      }
      error={error}
    />
  );
}
