export const defaultPaneLabels = ['Left', 'Right'] as const;

export const constrainedSizes = {
  left: { minSize: 15, maxSize: 60 },
  right: { minSize: 20 },
} as const;

export const nestedLayoutContent = {
  outer: { left: 'Sidebar' },
  inner: { top: 'Editor', bottom: 'Terminal' },
} as const;
