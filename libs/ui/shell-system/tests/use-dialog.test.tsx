import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import * as React from 'react';

import { useDialog } from '@/dialog';
import type { UseDialogOptions, UseDialogResult } from '@/dialog';

/**
 * `useDialog` — composes useDisclosure (controlled/uncontrolled) and adds
 * dialog-specific outputs (dialog/backdrop prop bundlers, dialogRef,
 * restoreFocusRef). The dialog/inertness lifecycle lives in `<Dialog>` —
 * these tests pin the hook contract; `tests/dialog.test.tsx` pins the
 * outlet behaviour.
 */

function HookHarness({
  options,
  onResult,
}: {
  options?: UseDialogOptions;
  onResult?: (result: UseDialogResult) => void;
}): React.ReactElement {
  const result = useDialog(options);
  React.useEffect(() => {
    onResult?.(result);
  });
  const dialogProps = result.getDialogProps();
  const backdropProps = result.getBackdropProps();
  return (
    <>
      <button data-testid="trigger" {...result.getTriggerProps()}>
        Open
      </button>
      {result.open ? (
        <>
          <div data-testid="backdrop" {...backdropProps} />
          <div data-testid="dialog" {...dialogProps}>
            <button type="button" data-testid="ok">
              OK
            </button>
          </div>
        </>
      ) : null}
    </>
  );
}

describe('useDialog — controlled / uncontrolled (pass-through to useDisclosure)', () => {
  it('uncontrolled: defaultOpen seeds initial state, toggle flips it', () => {
    let captured: UseDialogResult | undefined;
    render(
      <HookHarness
        options={{ defaultOpen: false }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    expect(captured?.open).toBe(false);
    act(() => {
      captured?.toggle();
    });
    expect(captured?.open).toBe(true);
  });

  it('controlled: open wins over internal state; onOpenChange fires in both modes', () => {
    const onOpenChange = vi.fn();
    let captured: UseDialogResult | undefined;
    const { rerender } = render(
      <HookHarness
        options={{ open: false, onOpenChange }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    expect(captured?.open).toBe(false);

    // show() in controlled mode: fires onOpenChange but does not flip state
    // until consumer re-renders with the next controlled value.
    act(() => {
      captured?.show();
    });
    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(captured?.open).toBe(false);

    rerender(
      <HookHarness
        options={{ open: true, onOpenChange }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    expect(captured?.open).toBe(true);
  });

  it('getDialogProps returns role=dialog + aria-modal=true + tabIndex=-1 + id wired to trigger aria-controls', () => {
    let captured: UseDialogResult | undefined;
    const { getByTestId } = render(
      <HookHarness
        options={{ defaultOpen: true }}
        onResult={(r) => {
          captured = r;
        }}
      />,
    );
    const dialog = getByTestId('dialog');
    const trigger = getByTestId('trigger');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('tabindex')).toBe('-1');
    // id <-> aria-controls wiring (proven through useDisclosure).
    expect(dialog.id).toBeTruthy();
    expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
    expect(captured?.dialogRef.current).toBe(dialog);
  });
});

describe('useDialog — escape-to-close', () => {
  it('Escape on the dialog container calls hide() by default', () => {
    const onOpenChange = vi.fn();
    const { getByTestId, queryByTestId } = render(
      <HookHarness options={{ defaultOpen: true, onOpenChange }} />,
    );
    const dialog = getByTestId('dialog');
    expect(dialog).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(dialog, { key: 'Escape' });
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(queryByTestId('dialog')).toBeNull();
  });

  it('closeOnEscape={false} suppresses the Escape binding', () => {
    const onOpenChange = vi.fn();
    const { getByTestId } = render(
      <HookHarness options={{ defaultOpen: true, closeOnEscape: false, onOpenChange }} />,
    );
    const dialog = getByTestId('dialog');
    act(() => {
      fireEvent.keyDown(dialog, { key: 'Escape' });
    });
    // Hook did not call hide; outlet still mounted; onOpenChange not fired.
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(getByTestId('dialog')).toBeInTheDocument();
  });
});

describe('useDialog — focus restore', () => {
  it('restores focus to the previously-active element on close', () => {
    function Harness(): React.ReactElement {
      const dialog = useDialog({ defaultOpen: false });
      return (
        <>
          <button data-testid="opener" {...dialog.getTriggerProps()}>
            Open
          </button>
          {dialog.open ? (
            <div data-testid="dialog" {...dialog.getDialogProps()}>
              <button type="button" data-testid="ok" onClick={dialog.hide}>
                OK
              </button>
            </div>
          ) : null}
        </>
      );
    }
    const { getByTestId, queryByTestId } = render(<Harness />);
    const opener = getByTestId('opener') as HTMLButtonElement;
    opener.focus();
    expect(document.activeElement).toBe(opener);

    // Open via toggle.
    act(() => {
      opener.click();
    });
    const dialog = getByTestId('dialog');
    expect(dialog).toBeInTheDocument();
    // <Dialog>'s focus-on-open effect lives in the outlet; here we just
    // confirm the hook captured the restore target on the open transition.

    // Close via the OK button (which calls hide()).
    act(() => {
      (getByTestId('ok') as HTMLButtonElement).click();
    });
    expect(queryByTestId('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('StrictMode double-mount does NOT overwrite restoreFocusRef with the dialog itself', () => {
    // Repros the failure mode: under StrictMode, an effect runs mount →
    // cleanup → mount. If the open-effect re-snapshots activeElement on
    // the second mount, it would see the dialog (already focused by the
    // first mount's outlet) and lose the real pre-open target.
    function Harness(): React.ReactElement {
      const dialog = useDialog({ defaultOpen: false });
      return (
        <>
          <button data-testid="opener" {...dialog.getTriggerProps()}>
            Open
          </button>
          {dialog.open ? (
            <div data-testid="dialog" {...dialog.getDialogProps()}>
              <button type="button" data-testid="ok" onClick={dialog.hide}>
                OK
              </button>
            </div>
          ) : null}
        </>
      );
    }
    const { getByTestId, queryByTestId } = render(
      <React.StrictMode>
        <Harness />
      </React.StrictMode>,
    );
    const opener = getByTestId('opener') as HTMLButtonElement;
    opener.focus();
    expect(document.activeElement).toBe(opener);

    act(() => {
      opener.click();
    });
    expect(getByTestId('dialog')).toBeInTheDocument();

    act(() => {
      (getByTestId('ok') as HTMLButtonElement).click();
    });
    expect(queryByTestId('dialog')).toBeNull();
    // The restore target was captured on the FIRST mount and not
    // overwritten by the second mount's re-run of the open effect.
    expect(document.activeElement).toBe(opener);
  });
});

describe('useDialog — writer identity stability', () => {
  it('show / hide / toggle identities are stable across renders', () => {
    const { result, rerender } = renderHook(() => useDialog());
    const firstShow = result.current.show;
    const firstHide = result.current.hide;
    const firstToggle = result.current.toggle;
    rerender();
    expect(result.current.show).toBe(firstShow);
    expect(result.current.hide).toBe(firstHide);
    expect(result.current.toggle).toBe(firstToggle);
  });
});

describe('useDialog — backdrop click', () => {
  it('clicking backdrop calls hide() by default', () => {
    const onOpenChange = vi.fn();
    const { getByTestId } = render(<HookHarness options={{ defaultOpen: true, onOpenChange }} />);
    const backdrop = getByTestId('backdrop');
    act(() => {
      fireEvent.click(backdrop);
    });
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('closeOnBackdropClick={false} suppresses backdrop dismissal', () => {
    const onOpenChange = vi.fn();
    const { getByTestId } = render(
      <HookHarness options={{ defaultOpen: true, closeOnBackdropClick: false, onOpenChange }} />,
    );
    const backdrop = getByTestId('backdrop');
    act(() => {
      fireEvent.click(backdrop);
    });
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

afterEach(() => {
  // Reset focus to body to keep cross-test state clean.
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
});

beforeEach(() => {
  vi.clearAllMocks();
});
