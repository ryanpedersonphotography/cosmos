export const confirmDialogContent = {
  title: 'Confirm Action',
  body: 'Are you sure you want to proceed? This action cannot be undone.',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
} as const;

export const longDialogBody = Array.from({ length: 20 }, (_, i) =>
  `Paragraph ${i + 1}: Lorem ipsum dolor sit amet, consectetur adipiscing elit.`
);
