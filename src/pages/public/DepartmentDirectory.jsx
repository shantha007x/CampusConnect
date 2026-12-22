import { useState } from 'react'
import { useData } from '@/services/useData'
import { Heading, Data, EmptyState } from '@/components/Glass'
import { Departments } from '@/components/Catalog'
export function DepartmentDirectory() {
  const query = useData('/departments')
  const [search, set] = useState('')
  const [active, filter] = useState(false)
  return (
    <div className="wrap page">
      <Heading title="Departments" detail="Meet the departments behind campus programs." />
      <div className="glass panel flex flex-wrap items-center gap-5 mb-7">
        <input
          type="search"
          className="input flex-1 basis-60"
          aria-label="Search departments"
          placeholder="Department name or code"
          value={search}
          onChange={(e) => set(e.target.value)}
        />
        <label className="row">
          <input
            className="w-5 h-5 accent-indigo-500"
            type="checkbox"
            checked={active}
            onChange={(e) => filter(e.target.checked)}
          />
          With published programs
        </label>
      </div>
      <Data query={query}>
        {({ departments }) => {
          const list = departments.filter(
            (d) =>
              (!active || d.program_count > 0) &&
              (d.code + ' ' + d.name).toLowerCase().includes(search.trim().toLowerCase()),
          )
          return list.length ? (
            <Departments list={list} />
          ) : (
            <EmptyState title="No matching departments">
              <button
                className="btn"
                onClick={() => {
                  set('')
                  filter(false)
                }}
              >
                Clear filters
              </button>
            </EmptyState>
          )
        }}
      </Data>
    </div>
  )
}
