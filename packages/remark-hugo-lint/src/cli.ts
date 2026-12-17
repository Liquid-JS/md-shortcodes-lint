#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { Formatter } from './index.ts'

const usage = `Usage: remark-hugo-lint [--fix] [pathspec...]

Checks that markdown files are formatted, or formats them with --fix. Without pathspecs, it takes every
markdown file in the git repository that isn't ignored; pathspecs pick files the way git does, e.g.
'docs' or ':!archive'.`

const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        fix: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false }
    }
})

if (values.help) {
    console.log(usage)
    process.exit(0)
}

// The VS Code extension's default settings
const formatter = new Formatter({
    inlineMode: true,
    markdownAttributes: ['title', 'alt', 'caption']
})

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...positionals], { encoding: 'utf8' })
    .split('\n')
    // Files deleted but still in the index are left out
    .filter(file => file.endsWith('.md') && existsSync(file))

let unformatted = 0
for (const file of files) {
    const text = await readFile(file, 'utf8')
    const formatted = await formatter.format(text)
    if (formatted === text)
        continue
    if (values.fix) {
        await writeFile(file, formatted)
        console.log(`Formatted ${file}`)
    } else {
        unformatted++
        console.error(`Not formatted: ${file}`)
    }
}

if (unformatted) {
    console.error(`${unformatted} file(s) aren't formatted; run remark-hugo-lint --fix`)
    process.exitCode = 1
}
