import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import de from './locales/de.json'
import ja from './locales/ja.json'

const resources = {
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
  ja: { translation: ja },
}

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  })

export function mapMongoLanguageToCode(mongoLang?: string): string {
  if (!mongoLang) return 'en'
  const clean = mongoLang.trim().toUpperCase()
  switch (clean) {
    case 'SPANISH':
    case 'ES':
      return 'es'
    case 'FRENCH':
    case 'FR':
      return 'fr'
    case 'GERMAN':
    case 'DE':
      return 'de'
    case 'JAPANESE':
    case 'JA':
      return 'ja'
    case 'ENGLISH':
    case 'EN':
    default:
      return 'en'
  }
}

export function mapCodeToMongoLanguage(code: string): string {
  switch (code.toLowerCase()) {
    case 'es': return 'SPANISH'
    case 'fr': return 'FRENCH'
    case 'de': return 'GERMAN'
    case 'ja': return 'JAPANESE'
    case 'en':
    default: return 'ENGLISH'
  }
}

export default i18n
