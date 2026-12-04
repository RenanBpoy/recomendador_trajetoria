import { Check, ChevronDown, GraduationCap, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { searchPlanCourses } from '../../utils/planCourses.mjs'
import './PlanCourseSelect.css'

export default function PlanCourseSelect({ courses, value, onChange }) {
  const id = useId()
  const root = useRef(null)
  const trigger = useRef(null)
  const search = useRef(null)
  const list = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const selected = courses?.find((course) => course.codigo === value)
  const filtered = searchPlanCourses(courses, query)
  const listId = `${id}-courses`

  useEffect(() => {
    if (!open) return
    search.current?.focus()
    function outside(event) {
      if (!root.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  useEffect(() => {
    if (!open) return
    const item = list.current?.querySelector(`[data-index="${activeIndex}"]`)
    if (item && list.current) {
      const top = item.offsetTop
      const bottom = top + item.offsetHeight
      if (top < list.current.scrollTop) list.current.scrollTop = top
      else if (bottom > list.current.scrollTop + list.current.clientHeight) {
        list.current.scrollTop = bottom - list.current.clientHeight
      }
    }
  }, [open, activeIndex, query])

  function expand() {
    setQuery('')
    setActiveIndex(Math.max(0, courses?.findIndex((course) => course.codigo === value) ?? 0))
    setOpen(true)
  }

  function choose(course) {
    onChange(course.codigo)
    setOpen(false)
    trigger.current?.focus()
  }

  function navigate(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((index) => filtered.length ? (index + direction + filtered.length) % filtered.length : 0)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (filtered[activeIndex]) choose(filtered[activeIndex])
    }
  }

  return (
    <div ref={root} className={`plan-course-select${open ? ' is-open' : ''}`}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          trigger.current?.focus()
        }
      }}>
      <span id={`${id}-label`} className="plan-course-select__label">Curso desejado</span>
      <button ref={trigger} type="button" className="plan-course-select__trigger"
        aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? listId : undefined}
        disabled={!courses?.length} onClick={() => open ? setOpen(false) : expand()}
        onKeyDown={(event) => {
          if (!open && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault()
            expand()
          }
        }}>
        <GraduationCap size={19} aria-hidden="true" />
        <span id={`${id}-value`}>{selected?.nome || (courses === null ? 'Carregando cursos…' : courses.length ? 'Selecione um curso' : 'Nenhum curso disponível')}</span>
        <ChevronDown className="plan-course-select__chevron" size={17} aria-hidden="true" />
      </button>
      {open && <div className="plan-course-select__panel">
        <div className="plan-course-select__search">
          <Search size={17} aria-hidden="true" />
          <input ref={search} type="search" role="combobox" aria-label="Pesquisar curso por nome"
            aria-expanded="true" aria-autocomplete="list" aria-controls={listId}
            aria-activedescendant={filtered[activeIndex] ? `${id}-option-${activeIndex}` : undefined}
            placeholder="Pesquisar curso por nome" value={query}
            onChange={(event) => { setQuery(event.target.value); setActiveIndex(0) }} onKeyDown={navigate} />
        </div>
        <p className="plan-course-select__count" role="status">{filtered.length} {filtered.length === 1 ? 'curso encontrado' : 'cursos encontrados'}</p>
        <ul ref={list} id={listId} role="listbox" aria-label="Cursos disponíveis" className="plan-course-select__options">
          {filtered.map((course, index) => <li key={course.codigo} role="presentation">
            <button type="button" role="option" tabIndex={-1} id={`${id}-option-${index}`} data-index={index}
              aria-selected={course.codigo === value}
              className={`plan-course-select__option${index === activeIndex ? ' is-active' : ''}`}
              onMouseDown={(event) => event.preventDefault()} onClick={() => choose(course)}>
              <span><strong>{course.nome}</strong><small>Código {course.codigo}</small></span>
              {course.codigo === value && <Check size={17} aria-hidden="true" />}
            </button>
          </li>)}
        </ul>
        {!filtered.length && <p className="plan-course-select__empty">Nenhum curso encontrado. Tente outro nome.</p>}
      </div>}
    </div>
  )
}
