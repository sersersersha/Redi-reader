import { useMemo, useState } from 'react'
import type { SheetData } from '../../types'
import { useApp } from '../../store/AppContext'

export function SpreadsheetGrid({ sheets, editable }: { sheets: SheetData[]; editable: boolean }) {
  const { activeTab, patchTab, updateSheets } = useApp()
  const index = Math.min(activeTab?.sheetIndex || 0, Math.max(0, sheets.length - 1))
  const sheet = sheets[index] || { name: 'Sheet1', rows: [['']] }
  const [filter, setFilter] = useState('')
  const [sortCol, setSortCol] = useState<number | null>(null)
  const [sortDir, setSortDir] = useState<1 | -1>(1)
  const [editing, setEditing] = useState<{ r: number; c: number } | null>(null)

  const viewRows = useMemo(() => {
    let rows = sheet.rows.map((row, i) => ({ row, i }))
    if (filter.trim()) {
      const q = filter.toLowerCase()
      rows = rows.filter(({ row, i }) => i === 0 || row.some((c) => c.toLowerCase().includes(q)))
    }
    if (sortCol !== null) {
      const header = rows[0]
      const body = rows.slice(1).sort((a, b) => (a.row[sortCol] || '').localeCompare(b.row[sortCol] || '', undefined, { numeric: true }) * sortDir)
      rows = header ? [header, ...body] : body
    }
    return rows
  }, [sheet.rows, filter, sortCol, sortDir])

  const setCell = (r: number, c: number, value: string) => {
    const next = sheets.map((s, si) => {
      if (si !== index) return s
      const rows = s.rows.map((row) => [...row])
      while (rows.length <= r) rows.push([])
      while (rows[r].length <= c) rows[r].push('')
      rows[r][c] = value
      return { ...s, rows }
    })
    updateSheets(next)
  }

  const addRow = () => {
    const cols = Math.max(1, ...sheet.rows.map((r) => r.length))
    updateSheets(sheets.map((s, si) => (si === index ? { ...s, rows: [...s.rows, Array(cols).fill('')] } : s)))
  }
  const addCol = () => {
    updateSheets(sheets.map((s, si) => (si === index ? { ...s, rows: s.rows.map((r) => [...r, '']) } : s)))
  }
  const delRow = () => {
    if (sheet.rows.length <= 1) return
    updateSheets(sheets.map((s, si) => (si === index ? { ...s, rows: s.rows.slice(0, -1) } : s)))
  }
  const delCol = () => {
    updateSheets(sheets.map((s, si) => (si === index ? { ...s, rows: s.rows.map((r) => r.slice(0, -1)) } : s)))
  }

  const colCount = Math.max(1, ...sheet.rows.map((r) => r.length))

  return (
    <div className="sheet-wrap">
      <div className="sheet-tools">
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter rows" />
        {editable && (
          <>
            <button type="button" onClick={addRow}>Add row</button>
            <button type="button" onClick={addCol}>Add column</button>
            <button type="button" onClick={delRow}>Delete row</button>
            <button type="button" onClick={delCol}>Delete column</button>
          </>
        )}
      </div>
      <div className="sheet-scroll">
        <table className="sheet-table">
          <tbody>
            {viewRows.map(({ row, i }) => (
              <tr key={i}>
                {Array.from({ length: colCount }).map((_, c) => {
                  const value = row[c] || ''
                  const isHead = i === 0
                  return (
                    <td
                      key={c}
                      className={isHead ? 'head' : ''}
                      onClick={() => {
                        if (!editable && isHead) {
                          setSortCol(c)
                          setSortDir((d) => (sortCol === c ? ((d * -1) as 1 | -1) : 1))
                        } else if (editable) setEditing({ r: i, c })
                      }}
                    >
                      {editable && editing?.r === i && editing.c === c ? (
                        <input
                          autoFocus
                          value={value}
                          onChange={(e) => setCell(i, c, e.target.value)}
                          onBlur={() => setEditing(null)}
                        />
                      ) : (
                        value
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sheet-tabs">
        {sheets.map((s, i) => (
          <button key={s.name + i} type="button" className={i === index ? 'active' : ''} onClick={() => patchTab({ sheetIndex: i })}>
            {s.name}
          </button>
        ))}
      </div>
    </div>
  )
}
