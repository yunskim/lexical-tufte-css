import {ToolbarIcon} from '@lexical-tufte/editor-react';
import type {LexicalEditor} from 'lexical';
import {type CSSProperties, useId} from 'react';

import {DropDownItem} from '../../ui/DropDown';
import {actionShortcut, type TufteAction} from '../tufteActions';

export function headingPreviewStyle(
  editor: LexicalEditor,
): CSSProperties | undefined {
  const title = editor
    .getRootElement()
    ?.querySelector(':scope > .tufte-document-title');
  const size =
    title?.ownerDocument.defaultView?.getComputedStyle(title).fontSize;
  return size
    ? ({'--tufte-menu-title-size': size} as CSSProperties)
    : undefined;
}

export function TufteMenuGroup({
  label,
  items,
  style,
}: {
  label: string;
  style?: CSSProperties;
  items: readonly (readonly [
    action: TufteAction,
    run: () => void,
    unavailable?: string,
  ])[];
}) {
  const id = useId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      className="tufte-menu-group"
      style={style}>
      <div id={id} className="tufte-menu-group-label">
        {label}
      </div>
      {items.map(([action, run, unavailable]) => {
        const {title: name, icon, preview} = action;
        const shortcut = actionShortcut(action);
        const content = (
          <>
            <ToolbarIcon name={icon} className="tufte-action-icon" />
            <span className="text" data-tufte-preview={preview}>
              {name}
            </span>
            {shortcut && <kbd className="tufte-menu-shortcut" aria-hidden="true">{shortcut.title}</kbd>}
          </>
        );
        return unavailable ? (
          <button key={name} className="item wide" type="button" disabled title={unavailable}>
            {content}
          </button>
        ) : (
          <DropDownItem
            key={name}
            className="item wide"
            onClick={run}
            ariaKeyShortcuts={shortcut?.aria}
            title={shortcut ? `${name} (${shortcut.title})` : name}>
            {content}
          </DropDownItem>
        );
      })}
    </div>
  );
}
