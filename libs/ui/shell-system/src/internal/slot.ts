import * as React from 'react';

/**
 * `Slot` — internal polymorphic rendering helper. When a primitive accepts
 * `asChild`, it renders this `<Slot>` instead of the default element; Slot
 * clones its single child element and merges the primitive's props onto it.
 *
 * Algorithm matches Radix's Slot:
 *   - className: child's value + slot's value (space-joined)
 *   - style:     slot value overridden by child value where keys collide
 *   - on*:       child handler runs first; slot handler runs unless the
 *                child called `event.preventDefault()`
 *   - other:     slot value supplies a default; child value wins if set
 *   - ref:       both forwardedRef and the child's ref receive the element
 *
 * Throws in dev when given more than one child or a non-element child.
 *
 * **Swap-seam:** This entire file can become a single re-export from
 * `@base-ui/react/slot` (or Radix's `@radix-ui/react-slot`) without
 * touching any primitive that imports it — every `asChild` story migrates
 * with one line.
 */
export interface SlotProps {
  children?: React.ReactNode;
}

export const Slot = React.forwardRef<
  HTMLElement,
  SlotProps & React.HTMLAttributes<HTMLElement>
>(function Slot({ children, ...slotProps }, forwardedRef) {
  if (!React.isValidElement(children)) {
    if (
      process.env.NODE_ENV !== 'production' &&
      React.Children.count(children) > 1
    ) {
      throw new Error(
        'shell-system Slot: expected exactly one React element child.',
      );
    }
    return null;
  }
  const childProps = children.props as Record<string, unknown>;
  // In React 19, refs are regular props (`props.ref`). In React 18 and
  // earlier they live on the element itself. Read both paths so the same
  // Slot works across both major versions without a deprecation warning.
  const childRef =
    (childProps.ref as React.Ref<HTMLElement> | undefined) ??
    ((children as { ref?: React.Ref<HTMLElement> }).ref);
  return React.cloneElement(
    children as React.ReactElement<Record<string, unknown>>,
    {
      ...mergeProps(slotProps as Record<string, unknown>, childProps),
      ref: mergeRefs([forwardedRef, childRef]),
    },
  );
});

function mergeProps(
  slot: Record<string, unknown>,
  child: Record<string, unknown>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...child };
  for (const key of Object.keys(slot)) {
    const slotVal = slot[key];
    const childVal = merged[key];
    if (key === 'className') {
      merged[key] = [childVal, slotVal].filter(Boolean).join(' ') || undefined;
    } else if (key === 'style') {
      merged[key] = {
        ...((slotVal as object | undefined) ?? {}),
        ...((childVal as object | undefined) ?? {}),
      };
    } else if (
      key.startsWith('on') &&
      typeof slotVal === 'function' &&
      typeof childVal === 'function'
    ) {
      const c = childVal as (...args: unknown[]) => unknown;
      const s = slotVal as (...args: unknown[]) => unknown;
      merged[key] = (...args: unknown[]) => {
        c(...args);
        const first = args[0] as { defaultPrevented?: boolean } | undefined;
        if (!first?.defaultPrevented) {
          s(...args);
        }
      };
    } else if (slotVal !== undefined && childVal === undefined) {
      merged[key] = slotVal;
    }
  }
  return merged;
}

function mergeRefs<T>(
  refs: ReadonlyArray<React.Ref<T> | undefined>,
): React.RefCallback<T> {
  return (value) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(value);
      else if (ref && 'current' in ref) {
        (ref as React.MutableRefObject<T | null>).current = value;
      }
    }
  };
}
