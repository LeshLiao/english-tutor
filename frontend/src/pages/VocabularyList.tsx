import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { api, formatDate } from '../api'
import { Empty, ErrorBox, Loading } from '../components'

const PAGE_SIZE = 20

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** 把例句裡的單字（含 tunnels / tunneled 這類字尾變化）標成粗體。 */
function highlight(sentence: string, word: string): ReactNode {
  const re = new RegExp(`(\\b${escapeRegExp(word)}\\w*)`, 'gi')
  return sentence.split(re).map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part))
}

export default function VocabularyList() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const page = Math.max(1, Number(params.get('page') ?? '1'))
  const query = { q: q || undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }

  const qc = useQueryClient()
  const list = useQuery({ queryKey: ['vocabulary', query], queryFn: () => api.vocabulary(query) })
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteVocabulary(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['vocabulary'] }),
  })

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') next.delete(k)
      else next.set(k, v)
    }
    if (!('page' in changes)) next.delete('page') // 搜尋條件改變就回第一頁
    setParams(next)
  }

  const hasNext = (list.data?.length ?? 0) === PAGE_SIZE

  return (
    <>
      <h1>單字</h1>

      <form
        className="filters"
        onSubmit={(e) => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          update({ q: String(fd.get('q') ?? '') })
        }}
      >
        <label>
          關鍵字
          <input name="q" type="search" defaultValue={q} key={q} placeholder="比對單字與意思" />
        </label>
        <button type="submit" className="btn">
          搜尋
        </button>
        {q && (
          <button type="button" className="btn btn-ghost" onClick={() => setParams(new URLSearchParams())}>
            清除篩選
          </button>
        )}
      </form>

      {remove.error && <ErrorBox error={remove.error} />}
      {list.isPending && <Loading />}
      {list.error && <ErrorBox error={list.error} />}
      {list.data && list.data.length === 0 && (
        <Empty>
          {page > 1 ? '這一頁沒有資料' : q ? '沒有符合的單字' : '還沒有單字，在 Claude Code 輸入 /english-new <單字> 新增'}
        </Empty>
      )}

      <div className="vocab-list">
        {list.data?.map((v) => {
          const deleting = remove.isPending && remove.variables === v.id
          return (
            <article key={v.id} className="card vocab-card">
              <div className="vocab-head">
                <h2 className="vocab-word">{v.word}</h2>
                {v.part_of_speech && <span className="chip chip-muted">{v.part_of_speech}</span>}
                <span className="vocab-meaning">{v.meaning}</span>
                <span className="muted vocab-date">{formatDate(v.created_at)}</span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-delete"
                  disabled={deleting}
                  onClick={() => {
                    if (window.confirm(`確定要永久刪除單字「${v.word}」？`)) remove.mutate(v.id)
                  }}
                >
                  {deleting ? '刪除中…' : '刪除'}
                </button>
              </div>
              {v.examples.length > 0 && (
                <ol className="vocab-examples">
                  {v.examples.map((e) => (
                    <li key={e.id}>
                      <div>{highlight(e.sentence, v.word)}</div>
                      {e.translation && <div className="muted">{e.translation}</div>}
                    </li>
                  ))}
                </ol>
              )}
            </article>
          )
        })}
      </div>

      <div className="pager">
        <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
          ← 上一頁
        </button>
        <span className="muted">第 {page} 頁</span>
        <button type="button" className="btn btn-ghost" disabled={!hasNext} onClick={() => update({ page: String(page + 1) })}>
          下一頁 →
        </button>
      </div>
    </>
  )
}
