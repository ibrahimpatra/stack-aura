// Phone helpers. Arabic keyboards type Arabic-Indic digits (٠١٢٣…) and Persian ones (۰۱۲۳…): turn them into 0-9 first.
export function toAsciiDigits(s = '') {
  return String(s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}
export const normalizePhone = (s = '') => toAsciiDigits(s).replace(/[^\d+ ()-]/g, '').trim();
// Number for a wa.me link. Kuwait mobile numbers are 8 digits: add the 965 country code when it is missing.
export function waNumber(phone = '', defaultCountry = '965') {
  let d = toAsciiDigits(phone).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 8) d = defaultCountry + d;
  return d;
}
