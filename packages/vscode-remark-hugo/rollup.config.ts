import compiler from '@liquid-js/rollup-plugin-closure-compiler'
import commonjs from '@rollup/plugin-commonjs'
import json from '@rollup/plugin-json'
import { nodeResolve } from '@rollup/plugin-node-resolve'
import terser from '@rollup/plugin-terser'
import typescript from '@rollup/plugin-typescript'
import { defineConfig } from 'rollup'

// One ES module with everything but VS Code's API, which the editor provides (ES modules need VS Code 1.100)
export default defineConfig({
    input: 'src/extension.ts',
    output: {
        file: 'dist/extension.js',
        format: 'es',
        sourcemap: true
    },
    external: ['vscode'],
    plugins: [
        typescript({ tsconfig: './tsconfig.json', compilerOptions: { noEmit: false, declaration: false, rootDir: 'src', outDir: 'dist' } }),
        nodeResolve({ preferBuiltins: true, exportConditions: ['node'] }),
        commonjs(),
        json(),
        compiler({
            // VS Code runs extensions in Node, so skip the browser externs (their `document` clashes with micromark's)
            env: 'CUSTOM',
            language_in: 'ECMASCRIPT_NEXT',
            language_out: 'ECMASCRIPT_NEXT'
        }),
        terser()
    ]
})
