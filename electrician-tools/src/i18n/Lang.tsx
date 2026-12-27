import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { setNumberLocale } from "../calc/format"
import { translate } from "./en"

export type Lang = "es" | "en"

const KEY = "electrician-lang"

const LangContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void; t: (text: string) => string }>({
  lang: "es",
  setLang: () => undefined,
  t: (text) => text,
})

function readLang(): Lang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "es"
  } catch {
    return "es"
  }
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const initial = readLang()
    setNumberLocale(initial === "en" ? "en-US" : "es-ES")
    return initial
  })

  function setLang(next: Lang) {
    setNumberLocale(next === "en" ? "en-US" : "es-ES")
    setLangState(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* private mode */
    }
  }

  useEffect(() => {
    document.documentElement.lang = lang
    setNumberLocale(lang === "en" ? "en-US" : "es-ES")
  }, [lang])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (text: string) => translate(text, lang),
    }),
    [lang],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}

export function LangSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div className="lang" role="group" aria-label="ES | EN">
      <button type="button" aria-pressed={lang === "es"} onClick={() => setLang("es")}>
        ES
      </button>
      <span aria-hidden="true">|</span>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        EN
      </button>
    </div>
  )
}
