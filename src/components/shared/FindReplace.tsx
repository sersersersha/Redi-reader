import { useEffect } from 'react'
import { useApp } from '../../store/AppContext'
import { contentPlainText, findMatches } from '../../lib/stats'

export function FindReplace() {
  const { state, activeContent, setUi, findNext, replaceCurrent, replaceEvery } = useApp()
  const find = state.ui.find

  useEffect(() => {
    if (!find.open) return
    const text = contentPlainText(activeContent || undefined)
    const hits = findMatches(text, find.query, find.caseSensitive)
    setUi({ find: { ...find, matchCount: hits.length, matchIndex: hits.length ? Math.min(find.matchIndex, hits.length - 1) : 0 } })
  }, [find.open, find.query, find.caseSensitive, activeContent?.text])

  if (!find.open) return null
  return (
    <div className="find-bar">
      <input
        autoFocus
        value={find.query}
        placeholder="Find"
        onChange={(e) => setUi({ find: { ...find, query: e.target.value, matchIndex: 0 } })}
      />
      {state.mode !== 'read' && (
        <input
          value={find.replace}
          placeholder="Replace"
          onChange={(e) => setUi({ find: { ...find, replace: e.target.value } })}
        />
      )}
      <span>
        {find.matchCount ? find.matchIndex + 1 : 0}/{find.matchCount}
      </span>
      <button type="button" onClick={() => findNext(-1)}>Prev</button>
      <button type="button" onClick={() => findNext(1)}>Next</button>
      {state.mode !== 'read' && (
        <>
          <button type="button" onClick={replaceCurrent}>Replace</button>
          <button type="button" onClick={replaceEvery}>Replace all</button>
        </>
      )}
      <label>
        <input
          type="checkbox"
          checked={find.caseSensitive}
          onChange={(e) => setUi({ find: { ...find, caseSensitive: e.target.checked } })}
        />
        Aa
      </label>
      <button type="button" onClick={() => setUi({ find: { ...find, open: false } })}>Close</button>
    </div>
  )
}
