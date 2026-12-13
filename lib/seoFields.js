// Optional per-item SEO fields (projects and blog posts). Anything left empty falls back to the automatic text.
//   metaTitle / metaTitle_ar            (no brand name: " | stackaura.cc Kuwait" is added automatically)
//   metaDescription / metaDescription_ar
//   keywords: array of search phrases
import { loc } from './i18n';

export const SEO_LIMITS = { title: 60, description: 160 };
const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((x) => String(x).trim()).filter(Boolean);

export function seoOverrides(item, locale) {
  return {
    title: (loc(item, 'metaTitle', locale) || '').trim(),
    description: (loc(item, 'metaDescription', locale) || '').trim(),
    keywords: list(item?.keywords),
  };
}
export { list as seoList };
