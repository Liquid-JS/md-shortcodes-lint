import { Formatter } from 'remark-hugo-lint'
import * as vscode from 'vscode'

const formatter = () => {
    const config = vscode.workspace.getConfiguration('remarkHugo')
    if (config.get<boolean>('disableFormatter'))
        return
    return new Formatter({
        tokens: config.get<Array<[string, string]>>('tokens'),
        inlineMode: config.get<boolean>('inlineMode'),
        markdownAttributes: config.get<string[]>('markdownAttributes')
    })
}

async function format(document: vscode.TextDocument, range: vscode.Range) {
    const instance = formatter()
    if (!instance)
        return []
    return [new vscode.TextEdit(range, await instance.format(document.getText(range)))]
}

export function activate(context: vscode.ExtensionContext) {
    const selector: vscode.DocumentSelector = 'markdown'

    context.subscriptions.push(
        vscode.languages.registerDocumentFormattingEditProvider(selector, {
            provideDocumentFormattingEdits: document => format(document, document.validateRange(new vscode.Range(0, 0, document.lineCount, 0)))
        }),
        vscode.languages.registerDocumentRangeFormattingEditProvider(selector, {
            provideDocumentRangeFormattingEdits: (document, range) => format(document, range)
        })
    )
}
