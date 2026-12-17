import type { Extension as FromMarkdownExtension } from 'mdast-util-from-markdown'
import type { Options as ToMarkdownExtension } from 'mdast-util-to-markdown'
import { parseShortcode, writeShortcode, type Shortcode, type ShortcodeTokens } from './shortcode.ts'

/** Turns shortcode tokens into `shortcode` nodes */
export function shortcodeFromMarkdown(tokens: ReadonlyArray<ShortcodeTokens>): FromMarkdownExtension {
    return {
        enter: {
            shortcode(token) {
                this.enter({ type: 'shortcode', identifier: '', attributes: [], closing: false, selfClosing: false, startBlock: '', endBlock: '' }, token)
            }
        },
        exit: {
            shortcode(token) {
                const raw = this.sliceSerialize(token)
                const node = this.stack[this.stack.length - 1] as Shortcode
                for (const pair of tokens) {
                    const parsed = parseShortcode(raw, pair)
                    if (parsed) {
                        Object.assign(node, parsed)
                        break
                    }
                }
                this.exit(token)
            }
        }
    }
}

/** Writes `shortcode` nodes, with the values of `markdownAttributes` formatted by `formatMarkdown` */
export function shortcodeToMarkdown(markdownAttributes: ReadonlySet<string>, formatMarkdown: (value: string) => string): ToMarkdownExtension {
    return {
        handlers: {
            shortcode: (node: Shortcode) => writeShortcode(node, (name, value) =>
                markdownAttributes.has(name.toLowerCase()) ? formatMarkdown(value) : value)
        }
    }
}
