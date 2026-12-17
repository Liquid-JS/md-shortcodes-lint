import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect } from 'chai'

const cli = join(import.meta.dirname, 'cli.ts')

describe('remark-hugo-lint command', () => {
    let repo = ''
    const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { cwd: repo, encoding: 'utf8' })

    beforeEach(() => {
        repo = mkdtempSync(join(tmpdir(), 'remark-hugo-lint-'))
        execFileSync('git', ['init', '-q'], { cwd: repo })
        writeFileSync(join(repo, 'a.md'), '* a\n')
        writeFileSync(join(repo, 'b.md'), '-   b\n')
        writeFileSync(join(repo, '.gitignore'), 'ignored.md\n')
        writeFileSync(join(repo, 'ignored.md'), '* c\n')
    })

    afterEach(() => rmSync(repo, { recursive: true, force: true }))

    it('lists the files that aren\'t formatted, and fails', () => {
        const result = run()
        expect(result.status).to.equal(1)
        expect(result.stderr).to.include('Not formatted: a.md').and.not.include('b.md').and.not.include('ignored.md')
    })

    it('formats them with --fix, only those the pathspecs pick', () => {
        writeFileSync(join(repo, 'c.md'), '* c\n')
        expect(run('--fix', ':!c.md').status).to.equal(0)
        expect(readFileSync(join(repo, 'a.md'), 'utf8')).to.equal('-   a\n')
        expect(readFileSync(join(repo, 'c.md'), 'utf8')).to.equal('* c\n')
        expect(readFileSync(join(repo, 'ignored.md'), 'utf8')).to.equal('* c\n')
    })
})
