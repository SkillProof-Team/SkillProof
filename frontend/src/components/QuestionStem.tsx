import { formatQuestionText, hasProgrammingContext, isMathFragment, splitInlineQuestionText } from '../lib/formatText'
import './question-stem.css'

// 只识别明确的代码特征，不把语言名、版本号等普通英文当成代码。
function isCode(fragment: string, fields: Set<string>, programmingContext: boolean) {
  return fields.has(fragment)
    || /[a-zA-Z_]\w*\(|\w+\[\d+\]|[a-zA-Z_]\w*\s*[!=<>]*=|^(?:git |ls -|def |SELECT |UPDATE |\x60.+\x60)/.test(fragment)
    || (programmingContext && /\b\w+\s*[<>]=?\s*\w+\b/.test(fragment))
}

export function QuestionStem({ stem }: { stem: string }) {
  const text = formatQuestionText(stem)
  const firstLine = text.split(/\r?\n/, 1)[0]
  const rest = text.slice(firstLine.length)
  const columns = firstLine.match(/表\s*\w+\(([\w, ]+)\)/)?.[1]
  const fields = new Set(columns?.split(/,\s*/))
  // 表名和别名需同时满足声明语境及 alias.column 引用，避免标记普通英文短语。
  const tables = firstLine.match(/表为([^，。；？]+)/)?.[1]
  if (tables) {
    const aliases = new Set(Array.from(firstLine.matchAll(/([a-z_]\w*)\.\w+/gi), match => match[1]))
    for (const table of tables.split(/[和与、]/)) {
      const alias = table.trim().match(/^[a-z_]\w*\s+(?:AS\s+)?([a-z_]\w*)$/i)?.[1]
      if (alias && aliases.has(alias)) fields.add(table.trim())
    }
  }
  const programmingContext = hasProgrammingContext(firstLine)
  const parts = splitInlineQuestionText(firstLine)
  return <>
    {parts.map((part, index) => {
      // 中文题干引出代码时，半角冒号也属于正文。
      const fragment = part.trim().replace(/^:\s*(?=\w)/, '')
      if (index % 2 === 0 || !isCode(fragment, fields, programmingContext) || isMathFragment(fragment, firstLine)) return part
      const start = part.indexOf(fragment)
      return <span key={index}>{part.slice(0, start)}<code className="stem-inline">{fragment}</code>{part.slice(start + fragment.length)}</span>
    })}
    {rest && (/代码|输出|程序/.test(firstLine)
      ? <code className="stem-block">{rest.replace(/^\r?\n/, '')}</code>
      : rest)}
  </>
}
