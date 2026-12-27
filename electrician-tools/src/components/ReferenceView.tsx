import { referenceFor } from "../data/references"
import { useLang } from "../i18n/Lang"

export function ReferenceView({ id }: { id: string }) {
  const { t } = useLang()
  const ref = referenceFor(id)
  if (!ref) return null
  return (
    <div className="ref-sheet">
      {ref.notice ? (
        <p className="banner miss" role="status">
          {t(ref.notice)}
        </p>
      ) : null}
      {ref.lines ? (
        <ul className="notes">
          {ref.lines.map((line) => (
            <li key={line}>{t(line)}</li>
          ))}
        </ul>
      ) : null}
      {ref.tables?.map((table) => (
        <div className="table-wrap" key={table.caption}>
          <p className="table-caption">{t(table.caption)}</p>
          <table>
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column}>{t(column)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={`${table.caption}-${index}`}>
                  {row.map((cell, cellIndex) => (
                    <td key={`${index}-${cellIndex}`}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}
