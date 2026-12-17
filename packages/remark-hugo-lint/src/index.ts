import { DEFAULT_SCALAR_STYLE_RULES, dump, load, SCALAR_STYLE, type ScalarStyleRule } from 'js-yaml'
import type { Nodes, Root } from 'mdast'
import { cleanCurly, defaultTokens, shortcodes, type ShortcodeOptions } from 'remark-hugo-shortcodes'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkStringify, { type Options as StringifyOptions } from 'remark-stringify'
import { unified } from 'unified'

/**
 * How formatted markdown is written: `-` bullets with the text at the next tab stop, `_emphasis_`, `**strong**`,
 * code fenced with backticks when it has a language (indented otherwise), `#` headings, `* * *` rules, hard breaks as
 * two spaces, and tables with their columns lined up
 */
export const markdownStyle: StringifyOptions = {
    bullet: '-',
    bulletOrdered: '.',
    listItemIndent: 'tab',
    incrementListMarker: true,
    emphasis: '_',
    strong: '*',
    fence: '`',
    fences: false,
    rule: '*',
    ruleRepetition: 3,
    ruleSpaces: true,
    setext: false,
    closeAtx: false,
    quote: '"',
    handlers: {
        // Hard breaks as two spaces at the end of the line
        break: () => '  \n'
    }
}

/** Writes prose in plain characters: text, the titles and alt text of links and images, and shortcode values */
function plain(node: Nodes) {
    if (node.type == 'text')
        node.value = cleanCurly(node.value)
    if ((node.type == 'link' || node.type == 'image' || node.type == 'definition') && node.title)
        node.title = cleanCurly(node.title)
    if ((node.type == 'image' || node.type == 'imageReference') && node.alt)
        node.alt = cleanCurly(node.alt)
    if (node.type == 'shortcode')
        cleanCurly(node.attributes)
    if ('children' in node)
        node.children.forEach(plain)
}

const remarkPlain = () => (tree: Root) => plain(tree)

// Front matter written as js-yaml 4 did: collections inline, strings on one line, quoted if they span several
const { tryLongOrMultilineAsBlock: _block, ...scalarRules } = DEFAULT_SCALAR_STYLE_RULES
const multilineDoubleQuoted: ScalarStyleRule = layout => {
    if (layout.style === SCALAR_STYLE.PLAIN && /[\n\r]/.test(layout.node.value))
        layout.style = SCALAR_STYLE.DOUBLE_QUOTED
}
const yamlStyle = { flowLevel: 1, lineWidth: -1, scalarStyleRules: [multilineDoubleQuoted, ...Object.values(scalarRules)] }

// YAML front matter between `---` lines (or `= yaml =`), ending at `---` or `...`
const frontMatter = /^\uFEFF?(?:---|= yaml =)[ \t]*\r?\n([\s\S]*?)^(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/m

// A YAML comment: `#` at the start of a line or after whitespace (or in a quoted value, which keeps the front matter too)
const yamlComment = /(?:^|\s)#/

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Links to shortcodes, `[text]({{< ref "page" >}})`, aren't links to markdown (the destination has spaces), so their
 * brackets are written escaped; they're links once Hugo has replaced the shortcode, so they stay as they are
 */
const shortcodeLinks = (tokens: ShortcodeOptions['tokens'] = defaultTokens) => tokens.map(([start, end]) =>
    new RegExp(String.raw`\\\[((?:[^\]\\\n]|\\.)*)\]\\\((${escapeRegExp(start)}[\s\S]*?${escapeRegExp(end)})\)`, 'g'))

export class Formatter {
    readonly processor
    private readonly shortcodeLinks: RegExp[]

    constructor(options?: ShortcodeOptions) {
        this.shortcodeLinks = shortcodeLinks(options?.tokens)
        this.processor = unified()
            .use(remarkParse)
            .use(remarkGfm)
            .data('settings', markdownStyle)
            .use(shortcodes, options)
            .use(remarkPlain)
            .use(remarkStringify)
    }

    /**
     * Formats a markdown document, with its YAML front matter; front matter with comments or that isn't valid YAML is
     * kept as it is
     */
    async format(code: string) {
        let out = ''
        let content = code

        const match = frontMatter.exec(code)
        if (match?.index === 0 && yamlComment.test(match[1])) {
            // Writing it again would lose the comments
            out = match[0].trimEnd() + '\n'
            content = code.slice(match[0].length)
        } else if (match?.index === 0) {
            try {
                const attributes = load(match[1])
                if (attributes && typeof attributes == 'object' && Object.keys(attributes).length) {
                    out += `---\n${dump(cleanCurly(attributes), yamlStyle).trim()}\n---\n`
                }
            } catch {
                // Not YAML: kept as it is
                out = match[0].trimEnd() + '\n'
            }
            content = code.slice(match[0].length)
        }

        if (!content.trim())
            return out

        const formatted = this.shortcodeLinks.reduce(
            (text, pattern) => text.replace(pattern, '[$1]($2)'),
            String(await this.processor.process(content)))
        return (out ? out + '\n' : '') + formatted
    }
}
