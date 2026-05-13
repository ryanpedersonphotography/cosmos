import StyleDictionary from 'style-dictionary';

/**
 * Custom name transform: prepend "shell-" to the joined token path.
 *
 * Flat-keyed tokens (`pad-2xs`, `bg-0`, `tone-default-bg`) already use the
 * exact kebab-case naming we want in CSS. SD's default transforms produce
 * names like `color-bg-0` from path `["color", "bg", "0"]`; our JSON sources
 * keep token names flat at the top level, so `token.path` is a single segment
 * already containing the kebab name. Joining with "-" and prepending "shell-"
 * yields `shell-bg-0`, written as `--shell-bg-0` in the CSS output.
 */
StyleDictionary.registerTransform({
  name: 'name/shell',
  type: 'name',
  transform: (token) => `shell-${token.path.join('-')}`,
});

/**
 * Source files — base (theme-agnostic) plus the dark color palette.
 * Phase 3 will add a `light` platform that swaps `color.dark.json` for
 * `color.light.json` and writes to `light.css` with the `.shell-light`
 * selector.
 */
export default {
  source: ['tokens/base.json', 'tokens/color.dark.json'],
  platforms: {
    css: {
      transforms: [
        'attribute/cti',
        'name/shell',
        'time/seconds',
        'color/css',
      ],
      buildPath: 'src/tokens/',
      files: [
        {
          destination: 'tokens.css',
          format: 'css/variables',
          options: {
            selector: ':root',
            outputReferences: true,
            fileHeader: () => [
              'shell-system tokens — generated from tokens/*.json by style-dictionary.',
              'Do NOT hand-edit. Run `pnpm tokens` to regenerate after changing JSON sources.',
              '',
              'The default token palette is dark-themed. Override at :root or any scope to re-theme.',
              'There is no theme provider — these CSS variables ARE the theme system.',
            ],
          },
        },
      ],
    },
  },
};
