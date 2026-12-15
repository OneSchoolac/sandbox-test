import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import bn from "./locales/bn";
import en from "./locales/en";
import { initialLocale } from "./storage";

// react-i18next with typed resources (docs/specs/i18n §Frontend). One
// namespace per domain; English is the fallback. Catalogs are small, so they
// ship in the bundle; split a namespace out when it grows.
void i18n.use(initReactI18next).init({
  resources: { en, bn },
  lng: initialLocale(),
  fallbackLng: "en",
  supportedLngs: ["en", "bn"],
  defaultNS: "common",
  ns: Object.keys(en),
  interpolation: { escapeValue: false },
  returnNull: false,
});

export default i18n;
