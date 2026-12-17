# Hugo markdown formatter

[![GitHub license](https://img.shields.io/github/license/Liquid-JS/md-shortcodes-lint.svg)](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
[![installs](https://flat.badgen.net/vs-marketplace/i/HitkoDev.vscode-remark-hugo)](https://marketplace.visualstudio.com/items?itemName=HitkoDev.vscode-remark-hugo)
[![version](https://flat.badgen.net/vs-marketplace/v/HitkoDev.vscode-remark-hugo)](https://marketplace.visualstudio.com/items?itemName=HitkoDev.vscode-remark-hugo)

[remark](https://github.com/remarkjs/remark)-based formatter for markdown with [Hugo](https://gohugo.io/content-management/shortcodes/)-style shortcodes and YAML front matter, in the style of [remark-hugo-lint](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-lint#style). Use **Format Document** or **Format Selection** on a markdown file.

## Settings

| Setting                         | Default                            | What it does                                                             |
| ------------------------------- | ---------------------------------- | ------------------------------------------------------------------------ |
| `remarkHugo.disableFormatter`   | `false`                            | Turns the formatter off                                                  |
| `remarkHugo.tokens`             | `[["{{<", ">}}"], ["{{%", "%}}"]]` | Shortcode tokens, as `[start, end]`                                      |
| `remarkHugo.inlineMode`         | `true`                             | Find shortcodes within text, not only on lines of their own              |
| `remarkHugo.markdownAttributes` | `["title", "alt", "caption"]`      | Named parameters whose values are markdown, formatted as the document is |

[![Get extension](https://raw.githubusercontent.com/Liquid-JS/md-shortcodes-lint/master/packages/vscode-remark-hugo/images/install.png)](https://marketplace.visualstudio.com/items?itemName=HitkoDev.vscode-remark-hugo)

## See also

-   [remark shortcodes plugin](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-shortcodes)
-   [Formatter for markdown](https://github.com/Liquid-JS/md-shortcodes-lint/tree/master/packages/remark-hugo-lint)

## License

[MIT License](https://github.com/Liquid-JS/md-shortcodes-lint/blob/master/LICENSE)
