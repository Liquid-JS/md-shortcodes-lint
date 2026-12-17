import type { Node } from 'unist'

/** A shortcode's start and end tokens, as `[start, end]` */
export type ShortcodeTokens = readonly [start: string, end: string]

/** The tokens Hugo uses: `{{< name >}}` and `{{% name %}}` */
export const defaultTokens: ReadonlyArray<ShortcodeTokens> = [
    ['{{<', '>}}'],
    ['{{%', '%}}']
]

/** A shortcode's parameter: `[value]` when positional, `[name, value]` when named */
export type ShortcodeAttribute = [string] | [string, string]

/** A shortcode, opening, closing (`{{< /name >}}`) or self-closing (`{{< name />}}`) */
export interface Shortcode extends Node {
    type: 'shortcode'
    // Not `identifier`, which mdast keeps for definitions and the references to them
    name: string
    attributes: ShortcodeAttribute[]
    closing: boolean
    selfClosing: boolean
    startBlock: string
    endBlock: string
}

/** The same as `Shortcode`, by its earlier name */
export type ShortcodeAST = Shortcode

// Shortcodes in markdown trees: in text, or blocks of their own
declare module 'mdast' {
    interface RootContentMap {
        shortcode: Shortcode
    }
    interface PhrasingContentMap {
        shortcode: Shortcode
    }
}

export const isShortcode = (node: Node): node is Shortcode => node.type === 'shortcode'

/** The same as `isShortcode`, by its earlier name */
export const isShortcodeAST = isShortcode

const quotes = ['"', '`']

const isSpace = (char: string) => /\s/.test(char)

/**
 * Reads a shortcode from its start token to its end token, both included. Parameters are separated by whitespace,
 * named ones as `name=value`; values in `"` or `` ` `` may contain anything but an unescaped quote of their kind.
 */
export function parseShortcode(raw: string, [startBlock, endBlock]: ShortcodeTokens): Omit<Shortcode, 'type'> | undefined {
    if (!raw.startsWith(startBlock) || !raw.endsWith(endBlock) || raw.length < startBlock.length + endBlock.length)
        return
    const body = raw.slice(startBlock.length, raw.length - endBlock.length)
    let i = 0

    const skipSpace = () => {
        while (i < body.length && isSpace(body[i]))
            i++
    }
    // A `/` with only whitespace after it marks a self-closing shortcode
    const atSelfClosing = () => body[i] == '/' && !body.slice(i + 1).trim()
    const readPlain = (stopAtEquals: boolean) => {
        const from = i
        while (i < body.length && !isSpace(body[i]) && !(stopAtEquals && body[i] == '=') && !atSelfClosing())
            i++
        return body.slice(from, i)
    }

    skipSpace()
    const closing = body[i] == '/'
    if (closing) {
        i++
        skipSpace()
    }
    const name = readPlain(true)
    if (!name)
        return

    let selfClosing = false
    const attributes = new Array<ShortcodeAttribute>()
    let pending: string | undefined
    for (skipSpace(); i < body.length; skipSpace()) {
        if (atSelfClosing()) {
            selfClosing = true
            break
        }
        if (body[i] == '=') {
            i++
            continue
        }

        const asValue = pending !== undefined
        let param: string
        const quote = body[i]
        if (quotes.includes(quote)) {
            let end = i + 1
            while (end < body.length && !(body[end] == quote && body[end - 1] != '\\'))
                end++
            if (end >= body.length)
                return
            param = body.slice(i + 1, end).replaceAll('\\' + quote, quote)
            i = end + 1
        } else
            param = readPlain(!asValue)

        if (pending !== undefined) {
            attributes.push([pending, param])
            pending = undefined
        } else {
            skipSpace()
            if (body[i] == '=')
                pending = param
            else
                attributes.push([param])
        }
    }
    if (pending !== undefined)
        attributes.push([pending])

    return {
        name,
        attributes: closing ? [] : attributes,
        closing,
        selfClosing: !closing && selfClosing,
        startBlock,
        endBlock
    }
}

/** Writes a value plainly when it's only lowercase letters and digits, otherwise in quotes */
export function escapeAttribute(value: string, forceQuotes = false) {
    const hasQuotes = quotes.some(q => value.includes(q))
    const freeQuote = quotes.find(q => !value.includes(q))

    if (value.includes('\n'))
        return '`' + value.replaceAll('`', '\\`') + '`'
    if (hasQuotes && freeQuote)
        return freeQuote + value + freeQuote
    if (forceQuotes || hasQuotes || !/^[a-z0-9]+$/.test(value))
        return '"' + value.replaceAll('"', '\\"') + '"'
    return value
}

/** Writes a shortcode, with its values formatted by `formatValue` */
export function writeShortcode(node: Shortcode, formatValue: (name: string, value: string) => string = (_, value) => value) {
    const { name, attributes, closing, selfClosing, startBlock, endBlock } = node
    let result = startBlock + ' '
    if (closing)
        result += '/'
    result += name

    if (attributes.length)
        result += ' ' + attributes
            .map(attr => attr.length == 2
                // Names stay as they are
                ? attr[0] + '=' + escapeAttribute(formatValue(attr[0], attr[1]), true)
                : escapeAttribute(attr[0]))
            .join(' ')

    result += ' '
    if (selfClosing)
        result += '/'
    return result + endBlock
}

/**
 * Replaces typographic quotes, dashes and ellipses with plain ones, in strings, arrays and objects (in place)
 */
export function cleanCurly<T>(val: T): T {
    if (Array.isArray(val))
        return val.map(cleanCurly) as T
    if (val && typeof val == 'object') {
        for (const key of Object.keys(val))
            (val as Record<string, unknown>)[key] = cleanCurly((val as Record<string, unknown>)[key])
        return val
    }
    if (typeof val == 'string')
        return val
            .replace(/[‘’′]/g, "'")
            .replace(/[“”″]/g, '"')
            .replace(/–/g, '--')
            .replace(/—/g, '---')
            .replace(/…/g, '...') as T
    return val
}
