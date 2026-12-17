import { fromMarkdown } from 'mdast-util-from-markdown'
import { toMarkdown } from 'mdast-util-to-markdown'
// The processor data these plugins declare: the extensions and settings shortcodes add to and format with
import type {} from 'remark-parse'
import type {} from 'remark-stringify'
import type { Processor } from 'unified'
import { shortcodeFromMarkdown, shortcodeToMarkdown } from './mdast.ts'
import { cleanCurly, defaultTokens, type ShortcodeTokens } from './shortcode.ts'
import { shortcodeSyntax } from './syntax.ts'

export interface ShortcodeOptions {
    /**
     * Shortcode tokens, as `[start, end]`
     *
     * @default [['{{<', '>}}'], ['{{%', '%}}']]
     */
    tokens?: ReadonlyArray<readonly [string, string]>
    /**
     * Find shortcodes within text; otherwise only shortcodes on lines of their own are found, as blocks
     *
     * @default false
     */
    inlineMode?: boolean
    /**
     * Named parameters (case-insensitive) whose values are markdown, formatted as the document is
     *
     * @default []
     */
    markdownAttributes?: ReadonlyArray<string>
}

/**
 * remark plugin for Hugo-style shortcodes: parses them into `shortcode` nodes and writes them back
 */
export function shortcodes(this: Processor, options: ShortcodeOptions = {}) {
    const data = this.data()
    const tokens: ReadonlyArray<ShortcodeTokens> = options.tokens ?? defaultTokens
    const markdownAttributes = new Set((options.markdownAttributes ?? []).map(name => name.toLowerCase()))

    // With the document's own extensions and settings, as they are when it's written
    const formatMarkdown = (value: string) => {
        const tree = fromMarkdown(value, { extensions: data.micromarkExtensions ?? [], mdastExtensions: data.fromMarkdownExtensions ?? [] })
        return cleanCurly(toMarkdown(tree, { ...data.settings, extensions: data.toMarkdownExtensions ?? [] })).trim()
    }

    ;(data.micromarkExtensions ??= []).push(shortcodeSyntax(tokens, !options.inlineMode))
    ;(data.fromMarkdownExtensions ??= []).push(shortcodeFromMarkdown(tokens))
    ;(data.toMarkdownExtensions ??= []).push(shortcodeToMarkdown(markdownAttributes, formatMarkdown))
}

export default shortcodes

export { cleanCurly, defaultTokens, escapeAttribute, isShortcode, isShortcodeAST, parseShortcode, writeShortcode } from './shortcode.ts'
export type { Shortcode, ShortcodeAST, ShortcodeAttribute, ShortcodeTokens } from './shortcode.ts'
