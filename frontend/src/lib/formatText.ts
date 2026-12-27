/** 仅用于展示文案和知识点名称，题干、选项、命令及标识符保留原文。 */
export function formatDisplayText(text: string): string {
  return text
    .replace(/(\p{Script=Han})[ \u00a0\u3000]+(?=[a-zA-Z0-9])/gu, '$1')
    .replace(/([a-zA-Z0-9])[ \u00a0\u3000]+(?=\p{Script=Han})/gu, '$1')
}

// 只收紧独立算式，避免改动 SQL、赋值语句和编程题里的比较表达式。
const mathOperator = /[ \u00a0\u3000]*([<>]=?|[≤≥≠=+×÷*/^−-])[ \u00a0\u3000]*/gu

export function isMathFragment(fragment: string, context: string): boolean {
  if (/JavaScript|Python|SQL|代码|输出|赋值|执行|程序|运算符|表达式求值/i.test(context)) return false
  if (/^O\([\w\s²³+*/^()-]+\)$/.test(fragment)) return true
  if (!/数学|不等式|公式|约束|范围|满足|整数|复杂度|算法|上界|下界|取值|已知|求和/.test(context)) return false
  return /^(?:[a-zA-Z]|\d+(?:\.\d+)?)(?:\s*(?:[<>]=?|[≤≥≠=+×÷*/^−-])\s*(?:[a-zA-Z]|\d+(?:\.\d+)?))+$/.test(fragment)
}

/** 只排版题干、选项或解析首行的叙述文字，保留引号内示例及后续代码行。 */
export function formatQuestionText(text: string): string {
  return text.replace(/^[^\r\n]+/, line =>
    line.split(/(`[^`]*`|"[^"]*"|'[^']*'|“[^”]*”|‘[^’]*’)/u)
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
