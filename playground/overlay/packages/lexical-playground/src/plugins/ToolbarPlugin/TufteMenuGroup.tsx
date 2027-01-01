import {ToolbarIcon} from '@lexical-tufte/editor-react';
import {useId} from 'react';

import {DropDownItem} from '../../ui/DropDown';
import {actionShortcut, type TufteAction} from '../tufteActions';

export function TufteMenuGroup({
  label,
  items,
}: {
  label: string;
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
      className="tufte-menu-group">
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
