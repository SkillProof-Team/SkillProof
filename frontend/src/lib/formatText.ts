/** 仅用于展示文案和知识点名称，题干、选项、命令及标识符保留原文。 */
export function formatDisplayText(text: string): string {
  return text
    .replace(/(\p{Script=Han})[ \u00a0\u3000]+(?=[a-zA-Z0-9])/gu, '$1')
    .replace(/([a-zA-Z0-9])[ \u00a0\u3000]+(?=\p{Script=Han})/gu, '$1')
}

// 只收紧独立算式，避免改动 SQL、赋值语句和编程题里的比较表达式。
const mathOperator = /[ \u00a0\u3000]*([<>]=?|[≤≥≠=+×÷*/^−-])[ \u00a0\u3000]*/gu

export function hasProgrammingContext(text: string): boolean {
  return /JavaScript|Python|SQL|代码|输出|赋值|执行|程序|运算符|表达式求值/i.test(text)
}

export function isMathFragment(fragment: string, context: string): boolean {
  if (hasProgrammingContext(context)) return false
  if (/^O\([\w\s²³+*/^()-]+\)$/.test(fragment)) return true
  if (!/数学|不等式|公式|约束|范围|满足|整数|复杂度|算法|上界|下界|取值|已知|求和/.test(context)) return false
  return /^(?:[a-zA-Z]|\d+(?:\.\d+)?)(?:\s*(?:[<>]=?|[≤≥≠=+×÷*/^−-])\s*(?:[a-zA-Z]|\d+(?:\.\d+)?))+$/.test(fragment)
}

const codeLiteral = /`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/u
const proseQuote = /“[^”]*”|‘[^’]*’/u

// 路径含汉字和路径符号时，一并保留它前面的参数分隔空白。
const pathCharacter = String.raw`[\w\p{Script=Han}./\\:~-]`
const localizedPath = String.raw`[ \t\u00a0\u3000]+(?=${pathCharacter}*\p{Script=Han})(?=${pathCharacter}*[./\\])${pathCharacter}+`
// git add 后的纯中文路径也需要分隔空格，避免把“用于暂存”等说明当作路径。
const gitPath = String.raw`(?<=\bgit[ \t]+add)[ \t]+(?!用于|暂存(?=[，。；？！]|$))\p{Script=Han}+(?=$|[，。；？！]|[ \t]+后)`
const preservedQuestionPart = new RegExp(`(${codeLiteral.source}|${proseQuote.source}|${localizedPath}|${gitPath})`, 'u')
const inlineQuestionPart = new RegExp(String.raw`((?:${codeLiteral.source}|${localizedPath}|${gitPath}|[\x20-\x7e])+)`, 'u')

export function splitInlineQuestionText(line: string): string[] {
  return line.split(inlineQuestionPart)
}

/** 只排版首行的叙述文字，保留引号内示例、路径参数和后续代码行。 */
export function formatQuestionText(text: string): string {
  return text.replace(/^[^\r\n]+/, line =>
    line.split(preservedQuestionPart)
      .map((part, index) => {
        if (index % 2 !== 0) return part
        const prose = formatDisplayText(part)
        return prose.replace(/[\x20-\x7e≤≥≠×÷−²³\u00a0\u3000]+/gu, segment =>
          isMathFragment(segment.trim(), line) ? segment.replace(mathOperator, '$1') : segment,
        )
      })
      .join(''),
  )
}
