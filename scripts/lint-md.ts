import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { Formatter } from 'remark-hugo-lint'

// Formats the repository's markdown with our own formatter, as `eslint --fix` does for code

// The VS Code extension's default settings
const formatter = new Formatter({
    tokens: [['{{<', '>}}'], ['{{%', '%}}']],
    inlineMode: true,
    markdownAttributes: ['title', 'alt', 'caption']
})

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.md'], { encoding: 'utf8' })
    .split('\n')
    .filter(Boolean)

for (const file of files) {
    const text = await readFile(file, 'utf8')
    const formatted = await formatter.format(text)
    if (formatted !== text) {
        await writeFile(file, formatted)
        console.log(`Formatted ${file}`)
    }
}
