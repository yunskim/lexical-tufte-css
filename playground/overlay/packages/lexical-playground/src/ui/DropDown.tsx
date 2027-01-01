/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

import {calculateZoomLevel} from '@lexical/utils';
import {
  getComposedEventTarget,
  isDOMNode,
  registerEventListener,
} from 'lexical';
import * as React from 'react';
import {
  type JSX,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {createPortal} from 'react-dom';

import {focusNearestDescendant, isKeyboardInput} from '../utils/focusUtils';

type DropDownContextType = {
  registerItem: (ref: React.RefObject<null | HTMLButtonElement>) => void;
};

const DropDownContext = React.createContext<DropDownContextType | null>(null);

const dropDownPadding = 4;

export function DropDownItem({
  ariaKeyShortcuts,
  children,
  className,
  onClick,
  title,
}: {
  ariaKeyShortcuts?: string;
  children: React.ReactNode;
  className: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  title?: string;
}) {
  const ref = useRef<null | HTMLButtonElement>(null);

  const dropDownContext = React.useContext(DropDownContext);

  if (dropDownContext === null) {
    throw new Error('DropDownItem must be used within a DropDown');
  }

  const {registerItem} = dropDownContext;

  useEffect(() => {
    if (ref && ref.current) {
      registerItem(ref);
    }
  }, [ref, registerItem]);

  return (
    <button
      aria-keyshortcuts={ariaKeyShortcuts}
      className={className}
      onClick={onClick}
      ref={ref}
      title={title}
      type="button">
      {children}
    </button>
  );
}

function DropDownItems({
  children,
  dropDownRef,
  onClose,
  autofocus,
}: {
  children: React.ReactNode;
  dropDownRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  autofocus: boolean;
}) {
  const [items, setItems] =
    useState<React.RefObject<null | HTMLButtonElement>[]>();
  const [highlightedItem, setHighlightedItem] =
    useState<React.RefObject<null | HTMLButtonElement>>();

  const registerItem = useCallback(
    (itemRef: React.RefObject<null | HTMLButtonElement>) => {
      setItems(prev => (prev ? [...prev, itemRef] : [itemRef]));
    },
    [setItems],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const key = event.key;
    if (key === 'Escape') {
      onClose();
    }
    if (!items) {
      return;
    }

    if (['Escape', 'ArrowUp', 'ArrowDown', 'Tab'].includes(key)) {
      event.preventDefault();
    }

    if (key === 'Escape' || key === 'Tab') {
      onClose();
    } else if (key === 'ArrowUp') {
      setHighlightedItem(prev => {
        if (!prev) {
          return items[0];
        }
        const index = items.indexOf(prev) - 1;
        return items[index === -1 ? items.length - 1 : index];
      });
    } else if (key === 'ArrowDown') {
      setHighlightedItem(prev => {
        if (!prev) {
          return items[0];
        }
        return items[items.indexOf(prev) + 1];
      });
    }
  };

  const contextValue = useMemo(
    () => ({
      registerItem,
    }),
    [registerItem],
  );

  useEffect(() => {
    if (items && !highlightedItem) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHighlightedItem(items[0]);
    }

    if (highlightedItem && highlightedItem.current) {
      highlightedItem.current.focus();
    }
  }, [items, highlightedItem]);

  useEffect(() => {
    if (autofocus && dropDownRef.current) {
      focusNearestDescendant(dropDownRef.current);
    }
  }, [autofocus, dropDownRef]);

  return (
    <DropDownContext.Provider value={contextValue}>
      <div className="dropdown" ref={dropDownRef} onKeyDown={handleKeyDown}>
        {children}
      </div>
    </DropDownContext.Provider>
  );
}

export default function DropDown({
  disabled = false,
  buttonLabel,
  buttonAriaLabel,
  buttonClassName,
  buttonIconClassName,
  buttonIcon,
  children,
  stopCloseOnClickSelf,
  hideChevron,
}: {
  disabled?: boolean;
  buttonAriaLabel?: string;
  buttonClassName: string;
  buttonIconClassName?: string;
  buttonIcon?: ReactNode;
  buttonLabel?: string;
  children: ReactNode;
  stopCloseOnClickSelf?: boolean;
  hideChevron?: boolean;
}): JSX.Element {
  const dropDownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [showDropDown, setShowDropDown] = useState(false);
  const [shouldAutofocus, setShouldAutofocus] = useState(false);

  const handleClose = () => {
    setShowDropDown(false);
    if (buttonRef && buttonRef.current) {
      buttonRef.current.focus();
    }
  };

  useEffect(() => {
    const button = buttonRef.current;
    const menu = dropDownRef.current;
    if (!showDropDown || !button || !menu) return;
    const position = () => {
      const zoom = calculateZoomLevel(menu, true);
      const {bottom, left} = button.getBoundingClientRect();
      const top = bottom / zoom + dropDownPadding;
      menu.style.top = `${top}px`;
      menu.style.left = `${Math.max(0, Math.min(left / zoom, window.innerWidth / zoom - menu.offsetWidth - 20))}px`;
      menu.style.setProperty('--dropdown-top', `${top}px`);
    };
    position();
    const removeScroll = registerEventListener(button.ownerDocument, 'scroll', position);
    window.addEventListener('resize', position);
    return () => {
      removeScroll();
      window.removeEventListener('resize', position);
    };
  }, [showDropDown]);

  useEffect(() => {
    const button = buttonRef.current;

    if (button !== null && showDropDown) {
      const handle = (event: PointerEvent) => {
        // click bubbles up from a shadow tree with event.target retargeted
        // to the shadow host, which would make button.contains(target) false
        // and immediately close the dropdown. Use the composed-path target.
        const target = getComposedEventTarget(event);
        if (!isDOMNode(target)) {
          return;
        }

        const targetIsDropDownItem =
          dropDownRef.current && dropDownRef.current.contains(target);
        if (stopCloseOnClickSelf && targetIsDropDownItem) {
          return;
        }

        if (!button.contains(target)) {
          setShowDropDown(false);

          if (targetIsDropDownItem && isKeyboardInput(event)) {
            button.focus();
          }
        }
      };
      const doc = button.ownerDocument;
      // A toolbar can preserve the editor selection while opening the menu,
      // so Escape needs to work even when focus is outside the popup.
      const dismiss = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        setShowDropDown(false);
        button.focus();
      };
      const unlistenClick = registerEventListener(doc, 'click', handle);
      doc.addEventListener('keydown', dismiss, true);
      return () => {
        unlistenClick();
        doc.removeEventListener('keydown', dismiss, true);
      };
    }
  }, [dropDownRef, buttonRef, showDropDown, stopCloseOnClickSelf]);

  const handleOnClick = (e: React.MouseEvent) => {
    setShowDropDown(!showDropDown);
    setShouldAutofocus(isKeyboardInput(e));
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={buttonAriaLabel || buttonLabel}
        aria-expanded={showDropDown}
        className={buttonClassName}
        onClick={handleOnClick}
        ref={buttonRef}>
        {buttonIcon}
        {buttonIconClassName && <span className={buttonIconClassName} />}
        {buttonLabel && (
          <span className="text dropdown-button-text">{buttonLabel}</span>
        )}
        {!hideChevron && <i className="chevron-down" />}
      </button>

      {showDropDown &&
        createPortal(
          <DropDownItems
            dropDownRef={dropDownRef}
            onClose={handleClose}
            autofocus={shouldAutofocus}>
            {children}
          </DropDownItems>,
          buttonRef.current?.ownerDocument?.body ?? document.body,
        )}
    </>
  );
}
