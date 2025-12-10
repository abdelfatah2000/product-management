import i18next from 'i18next';
import Backend from 'i18next-fs-backend';
import { LanguageDetector } from 'i18next-http-middleware';
import path from 'path';
import { Language } from '../enums/';

const localesPath = path.resolve(__dirname, '../locales/{{lng}}/{{ns}}.json');

i18next
  .use(Backend)
  .use(LanguageDetector)
  .init({
    fallbackLng: Language.EN,
    supportedLngs: Object.values(Language),
    ns: ['services', 'errors', 'validation', 'common'],
    defaultNS: 'services',
    backend: {
      loadPath: localesPath,
    },
    detection: {
      order: ['header', 'querystring'],
      lookupQuerystring: 'lang',
      lookupHeader: 'lang',
      caches: false,
      checkWhitelist: true,
    },
    interpolation: {
      escapeValue: false,
    },
  });

export default i18next;


