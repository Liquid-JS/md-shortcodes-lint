# remark-hugo-shortcodes

[![GitHub license](https://img.shields.io/github/license/Liquid-JS/md-shortcodes-lint.svg)](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
[![npm](https://img.shields.io/npm/dm/remark-hugo-shortcodes.svg)](https://www.npmjs.com/package/remark-hugo-shortcodes)
[![version](https://img.shields.io/npm/v/remark-hugo-shortcodes.svg)](https://www.npmjs.com/package/remark-hugo-shortcodes)

[remark](https://github.com/remarkjs/remark) plugin for [Hugo](https://gohugo.io/content-management/shortcodes/)-style shortcodes: reads them into `shortcode` nodes and writes them back, so formatting a document leaves them working.

## Installation

    npm install remark-hugo-shortcodes

For remark 15 (unified 11). The package is ESM only.

## Example

```js
import { remark } from 'remark'
import { shortcodes } from 'remark-hugo-shortcodes'

const file = await remark()
    .use(shortcodes, {
        inlineMode: true,
        markdownAttributes: ['title', 'alt', 'caption']
    })
    .process('A {{< figure src="cat.png" title="My *cat*" >}} in text.')

console.log(String(file))
// A {{< figure src="cat.png" title="My *cat*" >}} in text.
```

## Options

| Option               | Default                            | What it does                                                                                      |
| -------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| `tokens`             | `[['{{<', '>}}'], ['{{%', '%}}']]` | Start and end tokens, as `[start, end]`                                                           |
| `inlineMode`         | `false`                            | Find shortcodes within text; otherwise only shortcodes on lines of their own are found, as blocks |
| `markdownAttributes` | `[]`                               | Named parameters (case-insensitive) whose values are markdown, formatted as the document is       |

## Syntax

A shortcode is its start token, a name, parameters separated by whitespace, and its end token: `{{< name "positional" named="value" >}}`. Values in `"` or `` ` `` can hold anything but an unescaped quote of their kind, including the end token and line breaks; other values end at whitespace. `{{< /name >}}` closes a shortcode, and `{{< name />}}` closes itself.

## Nodes

```ts
interface Shortcode extends Node {
    type: 'shortcode'
    identifier: string
    // [value] when positional, [name, value] when named
    attributes: Array<[string] | [string, string]>
    closing: boolean
    selfClosing: boolean
    startBlock: string
    endBlock: string
}
```

Shortcodes are phrasing content with `inlineMode`, flow content without it. `parseShortcode` and `writeShortcode` read and write one on their own.

## See also

-   [Formatter for markdown](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-lint)
-   [VS Code extension](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/vscode-remark-hugo)

## License

[MIT License](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
