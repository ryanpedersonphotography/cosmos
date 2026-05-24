export const basicMarkdown = `# Hello World

This is a **bold** and *italic* paragraph with a [link](https://example.com).

## Lists

- Item one
- Item two
- Item three

1. First
2. Second
3. Third
`;

export const codeAndTablesMarkdown = `## Code

\`\`\`typescript
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
\`\`\`

## Table

| Column A | Column B | Column C |
|----------|----------|----------|
| Value 1  | Value 2  | Value 3  |
| Value 4  | Value 5  | Value 6  |
`;

export const longMarkdown = Array.from({ length: 30 }, (_, i) =>
  `## Section ${i + 1}\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.\n`
).join('\n');

export const emptyMarkdown = '';
