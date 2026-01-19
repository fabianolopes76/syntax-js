'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import clsx from 'clsx'

function CopyIcon(props) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M7 3a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H7Z" />
      <path d="M4 7H3a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-1" />
    </svg>
  )
}

function CheckIcon(props) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m5 10 3 3 7-7" />
    </svg>
  )
}

export function TableOfContents({ tableOfContents }) {
  let [currentSection, setCurrentSection] = useState(tableOfContents[0]?.id)
  let [copied, setCopied] = useState(false)

  const handleCopyFullContent = useCallback(() => {
    const article = document.querySelector('article')
    if (!article) return

    const pageTitle = document.querySelector('h1')?.innerText || 'Documentação'
    
    // 1. Criando o Sumário em Markdown
    let markdown = `# ${pageTitle}\n\n## Sumário\n`
    tableOfContents.forEach((section) => {
      markdown += `- [${section.title}](#${section.id})\n`
      section.children.forEach((sub) => {
        markdown += `  - [${sub.title}](#${sub.id})\n`
      })
    })

    markdown += '\n---\n\n'

    // 2. Capturando o conteúdo e convertendo elementos básicos para MD
    // Selecionamos títulos, parágrafos, listas e blocos de código
    const elements = article.querySelectorAll('h2, h3, p, li, pre')
    elements.forEach((el) => {
      const tag = el.tagName
      const text = el.innerText.trim()

      if (tag === 'H2') markdown += `## ${text}\n\n`
      else if (tag === 'H3') markdown += `### ${text}\n\n`
      else if (tag === 'P') markdown += `${text}\n\n`
      else if (tag === 'LI') markdown += `* ${text}\n`
      else if (tag === 'PRE') markdown += `\`\`\`\n${text}\n\`\`\`\n\n`
    })

    navigator.clipboard.writeText(markdown).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [tableOfContents])

  let getHeadings = useCallback((tableOfContents) => {
    return tableOfContents
      .flatMap((node) => [node.id, ...node.children.map((child) => child.id)])
      .map((id) => {
        let el = document.getElementById(id)
        if (!el) return null
        let style = window.getComputedStyle(el)
        let scrollMt = parseFloat(style.scrollMarginTop)
        let top = window.scrollY + el.getBoundingClientRect().top - scrollMt
        return { id, top }
      })
      .filter((x) => x !== null)
  }, [])

  useEffect(() => {
    if (tableOfContents.length === 0) return
    let headings = getHeadings(tableOfContents)
    function onScroll() {
      let top = window.scrollY
      let current = headings[0]?.id
      for (let heading of headings) {
        if (top >= heading.top - 10) {
          current = heading.id
        } else {
          break
        }
      }
      setCurrentSection(current)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [getHeadings, tableOfContents])

  function isActive(section) {
    if (section.id === currentSection) return true
    if (!section.children) return false
    return section.children.findIndex(isActive) > -1
  }

  return (
    <div className="hidden xl:sticky xl:top-19 xl:-mr-6 xl:block xl:h-[calc(100vh-4.75rem)] xl:flex-none xl:overflow-y-auto xl:py-16 xl:pr-6">
      <nav aria-labelledby="on-this-page-title" className="w-56">
        <div className="mb-4 space-y-10">
          <button
            type="button"
            onClick={handleCopyFullContent}
            className="group flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            {copied ? (
              <CheckIcon className="h-4 w-4 stroke-emerald-500" />
            ) : (
              <CopyIcon className="h-4 w-4 stroke-slate-400 group-hover:stroke-slate-500 dark:stroke-slate-500 dark:group-hover:stroke-slate-400" />
            )}
            {copied ? 'Copiado!' : 'Copiar como markdown'}
          </button>

          <h2 id="on-this-page-title" className="font-display text-sm font-medium text-slate-900 dark:text-white">
            Nesta página
          </h2>
        </div>

        {tableOfContents.length > 0 && (
          <ol role="list" className="mt-4 space-y-3 text-sm">
            {tableOfContents.map((section) => (
              <li key={section.id}>
                <h3>
                  <Link
                    href={`#${section.id}`}
                    className={clsx(
                      isActive(section)
                        ? 'text-sky-500'
                        : 'font-normal text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300',
                    )}
                  >
                    {section.title}
                  </Link>
                </h3>
                {section.children.length > 0 && (
                  <ol role="list" className="mt-2 space-y-3 pl-5 text-slate-500 dark:text-slate-400">
                    {section.children.map((subSection) => (
                      <li key={subSection.id}>
                        <Link
                          href={`#${subSection.id}`}
                          className={isActive(subSection) ? 'text-sky-500' : 'hover:text-slate-600 dark:hover:text-slate-300'}
                        >
                          {subSection.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ol>
        )}
      </nav>
    </div>
  )
}