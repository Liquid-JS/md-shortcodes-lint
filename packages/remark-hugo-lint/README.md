# remark-hugo-lint

[![GitHub license](https://img.shields.io/github/license/Liquid-JS/md-shortcodes-lint.svg)](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
[![npm](https://img.shields.io/npm/dm/remark-hugo-lint.svg)](https://www.npmjs.com/package/remark-hugo-lint)
[![version](https://img.shields.io/npm/v/remark-hugo-lint.svg)](https://www.npmjs.com/package/remark-hugo-lint)

[remark](https://github.com/remarkjs/remark)-based formatter for markdown with [Hugo](https://gohugo.io/content-management/shortcodes/)-style shortcodes and YAML front matter.

## Installation

    npm install remark-hugo-lint

The package is ESM only.

## Example

```js
import { readFile, writeFile } from 'node:fs/promises'
import { Formatter } from 'remark-hugo-lint'

const formatter = new Formatter({
    inlineMode: true,
    markdownAttributes: ['title', 'alt', 'caption']
})

await writeFile('out.md', await formatter.format(await readFile('in.md', 'utf8')))
```

The options are [remark-hugo-shortcodes](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-shortcodes#options)'.

## Command

`remark-hugo-lint` checks that a git repository's markdown files are formatted, and fails if any aren't; `--fix` formats them. Pathspecs pick the files the way git does, e.g. `docs` or `':!archive'`; without them, it takes every markdown file that isn't ignored.

```json
{
    "scripts": {
        "lint:md": "remark-hugo-lint --fix"
    }
}
```

It uses the VS Code extension's default settings: shortcodes in text, with markdown in their `title`, `alt` and `caption`.

## Style

-   `-` bullets with the text at the next tab stop, numbered lists in order
-   `_emphasis_`, `**strong**`, `#` headings and `* * *` rules
-   code fenced with backticks when it has a language or is in or next to a list, indented otherwise
-   hard breaks as two spaces, and tables with their columns lined up
-   typographic quotes, dashes and ellipses in text written as plain `"`, `'`, `--`, `---` and `...`; code stays as it is
-   front matter with one line per value and collections inline; front matter with comments, or that isn't valid YAML, stays as it is
-   GitHub markdown: tables, task lists, strikethrough, footnotes and links

`markdownStyle` holds the settings for remark-stringify.

## See also

-   [remark shortcodes plugin](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-shortcodes)
-   [VS Code extension](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/vscode-remark-hugo)

## License

[MIT License](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
