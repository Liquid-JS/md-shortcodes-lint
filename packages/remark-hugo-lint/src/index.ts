import { DEFAULT_SCALAR_STYLE_RULES, dump, load, SCALAR_STYLE, type ScalarStyleRule } from 'js-yaml'
import type { Code, Link, Nodes, Parents, Root } from 'mdast'
import { defaultHandlers, type Join } from 'mdast-util-to-markdown'
import { cleanCurly, defaultTokens, shortcodes, type ShortcodeOptions } from 'remark-hugo-shortcodes'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkStringify, { type Options as StringifyOptions } from 'remark-stringify'
import { unified } from 'unified'

/**
 * Whether code is in a list item or right before or after a list, where indented code would change the list: join it,
 * make it loose, or turn a list after it that doesn't start at 1 into text
 */
function inOrNextToList(node: Code, parent?: Parents) {
    if (parent?.type == 'listItem')
        return true
    const siblings: Nodes[] = parent?.children ?? []
    const index = siblings.indexOf(node)
    return siblings[index - 1]?.type == 'list' || siblings[index + 1]?.type == 'list'
}

/**
 * Lines before code that's fenced for a list, as fenced code has them: a blank line after a list (indented code would
 * need `<!---->` there), and in a list item none unless the item has blank lines (indented code would make it loose)
 */
const beforeListCode: Join = (left, right, parent) => {
    if (right.type != 'code' || right.lang)
        return undefined
    if (parent.type == 'listItem')
        return parent.spread ? 1 : 0
    if (left.type == 'list')
        return 1
    return undefined
}

// An email autolink's address, as CommonMark reads one
const email = /^mailto:[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*$/i

/**
 * How formatted markdown is written: `-` bullets with the text at the next tab stop, `_emphasis_`, `**strong**`,
 * code fenced with backticks when it has a language or is in or next to a list (indented otherwise), `#` headings, `* * *`
 * rules, hard breaks as two spaces, and tables with their columns lined up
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
    join: [beforeListCode],
    handlers: {
        // Hard breaks as two spaces at the end of the line
        break: () => '  \n',
        // A mailto: link to what isn't an email address keeps its brackets, which as an autolink would be text
        link: (node: Link, parent, state, info) => {
            if (!node.url.startsWith('mailto:') || email.test(node.url))
                return defaultHandlers.link(node, parent, state, info)
            const { resourceLink } = state.options
            state.options.resourceLink = true
            try {
                return defaultHandlers.link(node, parent, state, info)
            } finally {
                state.options.resourceLink = resourceLink
            }
        },
        // Fenced in or next to a list, which indented code would change
        code: (node: Code, parent, state, info) => {
            if (!inOrNextToList(node, parent))
                return defaultHandlers.code(node, parent, state, info)
            const { fences } = state.options
            state.options.fences = true
            try {
                return defaultHandlers.code(node, parent, state, info)
            } finally {
                state.options.fences = fences
            }
        }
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
