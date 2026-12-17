import { expect } from 'chai'
import type { Root, RootContent } from 'mdast'
import { remark } from 'remark'
import { shortcodes, type ShortcodeOptions, type Shortcode } from './index.ts'

const processor = (options?: ShortcodeOptions) => remark().use(shortcodes, options)

const parse = (markdown: string, options?: ShortcodeOptions) => processor(options).runSync(processor(options).parse(markdown)) as Root

const format = (markdown: string, options?: ShortcodeOptions) => String(processor(options).processSync(markdown))

/** Shortcodes in the tree, in the order they appear */
function found(markdown: string, options?: ShortcodeOptions) {
    const result = new Array<Omit<Shortcode, 'type' | 'position'>>()
    const visit = (node: Root | RootContent) => {
        if (node.type == 'shortcode') {
            const { type: _type, position: _position, ...rest } = node
            result.push(rest)
        }
        if ('children' in node)
            node.children.forEach(visit)
    }
    visit(parse(markdown, options))
    return result
}

const inline: ShortcodeOptions = { inlineMode: true }

describe('remark-hugo-shortcodes', () => {
    describe('parsing', () => {
        it('reads names, named and positional parameters', () => {
            expect(found('A {{< figure src="a.png" "caption" lazy >}} b', inline)).to.deep.equal([{
                name: 'figure',
                attributes: [['src', 'a.png'], ['caption'], ['lazy']],
                closing: false,
                selfClosing: false,
                startBlock: '{{<',
                endBlock: '>}}'
            }])
        })

        it('reads closing and self-closing shortcodes', () => {
            const [open, close, self] = found('{{% notice info %}}\nText\n{{% /notice %}} {{< br />}}', inline)
            expect(open).to.include({ name: 'notice', closing: false, startBlock: '{{%' })
            expect(close).to.include({ name: 'notice', closing: true, selfClosing: false })
            expect(close.attributes).to.deep.equal([])
            expect(self).to.include({ name: 'br', selfClosing: true })
        })

        it('leaves `identifier` to definitions and references, so lint rules don\'t take shortcodes for them', () => {
            expect(found('See {{< ref "page" >}}.', inline)[0]).to.not.have.property('identifier')
        })

        it('keeps the end token and escaped quotes in quoted values', () => {
            expect(found('{{< x a=">}}" b="say \\"hi\\"" >}}', inline)[0].attributes).to.deep.equal([['a', '>}}'], ['b', 'say "hi"']])
        })

        it('reads values over several lines', () => {
            expect(found('{{< x attr=`multi\nline` / >}}', inline)[0]).to.deep.include({ attributes: [['attr', 'multi\nline']], selfClosing: true })
        })

        it('reads a slash in an unquoted value as part of it', () => {
            expect(found('{{< figure src=a/b.png >}}', inline)[0]).to.deep.include({ attributes: [['src', 'a/b.png']], selfClosing: false })
        })

        it('reads spaces around `=`', () => {
            expect(found('{{< x a = "b" >}}', inline)[0].attributes).to.deep.equal([['a', 'b']])
        })

        it('leaves text without an end token, or without a name, as it is', () => {
            expect(found('{{< x "open >}} and {{< >}}', inline)).to.deep.equal([])
        })

        it('finds only shortcodes on lines of their own without `inlineMode`', () => {
            expect(found('{{< figure src="a.png" >}}\n\nText {{< icon >}}\n\n{{< a >}} b').map(s => s.name)).to.deep.equal(['figure'])
        })

        it('uses the given tokens', () => {
            expect(found('A [[ x y ]] {{< z >}}', { ...inline, tokens: [['[[', ']]']] }).map(s => s.name)).to.deep.equal(['x'])
        })
    })

    describe('writing', () => {
        it('writes shortcodes with single spaces, quoting values as needed', () => {
            expect(format('{{<figure   src=a.png  Title="Some title" />}}\n')).to.equal('{{< figure src="a.png" Title="Some title" />}}\n')
        })

        it('writes positional values plainly when they are only lowercase letters and digits', () => {
            expect(format('{{< gist spf13 7896402 "Main.go" >}}\n')).to.equal('{{< gist spf13 7896402 "Main.go" >}}\n')
        })

        it('picks a quote the value doesn\'t contain', () => {
            expect(format('{{< x a=`say "hi"` >}}\n')).to.equal('{{< x a=`say "hi"` >}}\n')
        })

        it('writes values over several lines in backticks', () => {
            expect(format('A {{< x attr=`multi\nline` / >}}\n', inline)).to.equal('A {{< x attr=`multi\nline` />}}\n')
        })

        it('formats markdown values with the document\'s settings', () => {
            const formatted = remark()
                .data('settings', { emphasis: '_' })
                .use(shortcodes, { markdownAttributes: ['Caption'] })
                .processSync('{{< figure caption="A *fancy* “title”" >}}\n')
            expect(String(formatted)).to.equal('{{< figure caption=`A _fancy_ "title"` >}}\n')
        })

        it('leaves markdown in shortcodes\' text alone', () => {
            expect(format('A {{< x "_b_" >}} _c_\n', inline)).to.equal('A {{< x "_b_" >}} *c*\n')
        })
    })
})
