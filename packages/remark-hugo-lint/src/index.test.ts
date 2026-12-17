import { expect } from 'chai'
import { Formatter } from './index.ts'

const formatter = new Formatter({ inlineMode: true, markdownAttributes: ['title', 'alt', 'caption'] })
const format = (markdown: string) => formatter.format(markdown)

describe('remark-hugo-lint', () => {
    describe('style', () => {
        it('writes lists with the text at the next tab stop, numbered in order', async () => {
            expect(await format('* a\n* b\n    * c\n\n1. one\n1. two\n')).to.equal('-   a\n-   b\n    -   c\n\n1.  one\n2.  two\n')
        })

        it('writes emphasis, strong, headings and rules', async () => {
            expect(await format('Title\n=====\n\n*a* __b__\n\n---\n')).to.equal('# Title\n\n_a_ **b**\n\n* * *\n')
        })

        it('fences code with a language and indents code without one', async () => {
            expect(await format('~~~js\na()\n~~~\n\n```\nb()\n```\n')).to.equal('```js\na()\n```\n\n    b()\n')
        })

        it('keeps hard breaks as two spaces', async () => {
            expect(await format('a  \nb\n')).to.equal('a  \nb\n')
        })

        it('lines up tables', async () => {
            expect(await format('| a | b |\n|:--|--:|\n| long | c |\n')).to.equal('| a    |  b |\n| :--- | -: |\n| long |  c |\n')
        })

        it('reads GitHub markdown: footnotes, task lists, strikethrough and links', async () => {
            expect(await format('A[^1] ~~b~~ www.example.com.\n\n- [x] done\n\n[^1]: Note.\n'))
                .to.equal('A[^1] ~~b~~ [www.example.com](http://www.example.com).\n\n-   [x] done\n\n[^1]: Note.\n')
        })

        it('formats its own output the same', async () => {
            const once = await format('---\ntitle: “A”\n---\n\n* a\n\n| x |\n|-|\n| y |\n\n{{< figure src="a.png" >}}\n')
            expect(await format(once)).to.equal(once)
        })
    })

    describe('plain characters', () => {
        it('replaces typographic quotes, dashes and ellipses in text, but not in code', async () => {
            expect(await format('“a” – b — c…\n\n`“d”`\n\n```js\n// 0–1\n```\n'))
                .to.equal('"a" -- b --- c...\n\n`“d”`\n\n```js\n// 0–1\n```\n')
        })

        it('replaces them in shortcode values, which keep their quotes', async () => {
            expect(await format('{{< figure title="A *fancy* “title”" >}}\n')).to.equal('{{< figure title=`A _fancy_ "title"` >}}\n')
        })
    })

    describe('code and lists', () => {
        it('fences code next to a list, so the list stays as it is', async () => {
            expect(await format('1. a\n2. b\n\n```\ncode\n```\n\n3. c\n')).to.equal('1.  a\n2.  b\n\n```\ncode\n```\n\n3.  c\n')
        })

        it('fences code in a list item, which stays tight', async () => {
            expect(await format('- a\n  ```\n  code\n  ```\n- b\n')).to.equal('-   a\n    ```\n    code\n    ```\n-   b\n')
        })

        it('indents code elsewhere', async () => {
            expect(await format('Text\n\n```\ncode\n```\n')).to.equal('Text\n\n    code\n')
        })
    })

    describe('links', () => {
        it('keeps the brackets of a mailto: link that isn\'t to an email address', async () => {
            expect(await format('[a@1.0.](mailto:a@1.0.) [a@b.c](mailto:a@b.c)\n')).to.equal('[a@1.0.](mailto:a@1.0.) <a@b.c>\n')
        })
    })

    describe('front matter', () => {
        it('writes YAML front matter in its style: one line per value, collections inline', async () => {
            expect(await format('---\ntitle: \'A “quoted” title\'\nintro: "Line\\nline"\nnested:\n  list:\n    - a\n---\n\nText\n'))
                .to.equal('---\ntitle: A "quoted" title\nintro: "Line\\nline"\nnested: {list: [a]}\n---\n\nText\n')
        })

        it('writes only the front matter of a page without content', async () => {
            expect(await format('---\ntitle: A\n---\n\n\n')).to.equal('---\ntitle: A\n---\n')
        })

        it('leaves front matter that isn\'t YAML as it is', async () => {
            expect(await format('---\na: [b\n---\n\n*Text*\n')).to.equal('---\na: [b\n---\n\n_Text_\n')
        })

        it('leaves YAML front matter with comments as it is, so they stay', async () => {
            expect(await format('---\n# Draft\ntitle: A # short\nlist:\n  - a\n---\n\n*Text*\n'))
                .to.equal('---\n# Draft\ntitle: A # short\nlist:\n  - a\n---\n\n_Text_\n')
        })
    })

    describe('shortcodes', () => {
        it('keeps links to shortcodes as they are', async () => {
            expect(await format('See [the page]({{< ref "docs/page.md" >}}) and [x]({{% relref y %}}).\n'))
                .to.equal('See [the page]({{< ref "docs/page.md" >}}) and [x]({{% relref y %}}).\n')
        })

        it('keeps blocks between shortcodes', async () => {
            expect(await format('{{% notice info %}}\nSome *text*.\n{{% /notice %}}\n')).to.equal('{{% notice info %}}\nSome _text_.\n{{% /notice %}}\n')
        })
    })
})
