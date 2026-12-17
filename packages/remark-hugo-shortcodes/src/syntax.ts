import { factorySpace } from 'micromark-factory-space'
import { markdownLineEnding, markdownLineEndingOrSpace } from 'micromark-util-character'
import { codes, types } from 'micromark-util-symbol'
import type { Code, Construct, Extension, State, Tokenizer } from 'micromark-util-types'
import type { ShortcodeTokens } from './shortcode.ts'

declare module 'micromark-util-types' {
    interface TokenTypeMap {
        shortcode: 'shortcode'
        shortcodeData: 'shortcodeData'
    }
}

const quoteCodes = new Set<Code>([codes.quotationMark, codes.graveAccent])

/**
 * Finds where a shortcode ends: at the first end token outside a quoted value. A quote starts a value only at the
 * start of a parameter, after whitespace or `=`.
 */
function shortcodeConstruct([startBlock, endBlock]: ShortcodeTokens, flow: boolean): Construct {
    const tokenizeEnd: Tokenizer = (effects, ok, nok) => {
        let index = 0
        const end: State = code => {
            if (code !== endBlock.charCodeAt(index))
                return nok(code)
            effects.consume(code)
            return ++index == endBlock.length ? ok : end
        }
        return end
    }
    const endConstruct: Construct = { tokenize: tokenizeEnd, partial: true }

    const tokenize: Tokenizer = (effects, ok, nok) => {
        let index = 0
        // `lead`: before the name, `plain`: in the name or an unquoted value, `gap`: between parameters
        let state: 'lead' | 'plain' | 'gap' | 'quoted' = 'lead'
        let quote: Code = null
        let previous: Code = null
        let named = false
        let inData = false

        const start: State = code => {
            effects.enter('shortcode')
            return open(code)
        }
        const open: State = code => {
            if (code !== startBlock.charCodeAt(index))
                return nok(code)
            effects.consume(code)
            return ++index == startBlock.length ? inside : open
        }
        const inside: State = code => {
            if (code === codes.eof || (flow && markdownLineEnding(code)))
                return nok(code)
            // Line endings in tokens of their own, as in code spans
            if (markdownLineEnding(code)) {
                if (inData) {
                    effects.exit('shortcodeData')
                    inData = false
                }
                effects.enter(types.lineEnding)
                effects.consume(code)
                effects.exit(types.lineEnding)
                if (state != 'quoted' && state != 'lead')
                    state = 'gap'
                return inside
            }
            if (!inData) {
                effects.enter('shortcodeData')
                inData = true
            }
            if (state != 'quoted' && code === endBlock.charCodeAt(0))
                return effects.attempt(endConstruct, ended, character)(code)
            return character(code)
        }
        const character: State = code => {
            if (state == 'quoted') {
                if (code === quote && previous !== codes.backslash)
                    state = 'gap'
            } else if (markdownLineEndingOrSpace(code)) {
                if (state != 'lead')
                    state = 'gap'
            } else if (state == 'lead') {
                if (code !== codes.slash) {
                    state = 'plain'
                    named = true
                }
            } else if (code === codes.equalsTo)
                state = 'gap'
            else if (state == 'gap') {
                if (quoteCodes.has(code)) {
                    state = 'quoted'
                    quote = code
                } else
                    state = 'plain'
            }

            effects.consume(code)
            // To tell an escaped quote
            previous = code
            return inside
        }
        const ended: State = code => {
            if (!named)
                return nok(code)
            effects.exit('shortcodeData')
            effects.exit('shortcode')
            if (!flow)
                return ok(code)
            return factorySpace(effects, lineEnd, types.whitespace)(code)
        }
        const lineEnd: State = code => code === codes.eof || markdownLineEnding(code) ? ok(code) : nok(code)

        return start
    }

    return { name: 'shortcode', tokenize }
}

/** Syntax extension for shortcodes, in text or as blocks of their own (`flow`) */
export function shortcodeSyntax(tokens: ReadonlyArray<ShortcodeTokens>, flow: boolean): Extension {
    const constructs: Record<number, Construct[]> = {}
    for (const pair of tokens)
        (constructs[pair[0].charCodeAt(0)] ??= []).push(shortcodeConstruct(pair, flow))
    return flow ? { flow: constructs } : { text: constructs }
}

