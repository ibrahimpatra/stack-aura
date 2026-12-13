// SEO box for the project and blog editors.
import { SEO_LIMITS, seoList } from '../../lib/seoFields';

const L = { color: '#6B7280', fontFamily: 'IBM Plex Sans,sans-serif' };
const Count = ({ v = '', max }) => <span style={{ color: (v || '').length > max ? '#DB333D' : '#6B7280' }}>{(v || '').length}/{max}</span>;

export default function SeoFields({ form, up }) {
  return (
    <div className="rounded-xl p-6 mb-6" style={{ background: '#fff', border: '1px solid #E5E7EB' }}>
      <h3 className="font-bold mb-1" style={{ fontFamily: 'Syne,sans-serif', color: '#111' }}>SEO (Google)</h3>
      <p className="text-xs mb-4" style={L}>Optional. Empty = the page title and excerpt are used. The brand name is added to the title automatically.</p>
      <label className="text-xs mb-1.5 flex justify-between" style={L}><span>Meta title</span><Count v={form.metaTitle} max={SEO_LIMITS.title} /></label>
      <input className="input mb-3" value={form.metaTitle || ''} onChange={(e) => up('metaTitle')(e.target.value)} placeholder="e.g. Website for a driving school in Kuwait" />
      <label className="text-xs mb-1.5 flex justify-between" style={L}><span>Meta description</span><Count v={form.metaDescription} max={SEO_LIMITS.description} /></label>
      <textarea rows={2} className="input resize-none mb-3" value={form.metaDescription || ''} onChange={(e) => up('metaDescription')(e.target.value)} placeholder="One or two sentences that make people click." />
      <label className="text-xs mb-1.5 block" style={L}>Keywords (comma separated)</label>
      <input className="input mb-5" defaultValue={Array.isArray(form.keywords) ? form.keywords.join(', ') : (form.keywords || '')} key={JSON.stringify(form.keywords || [])} onBlur={(e) => up('keywords')(seoList(e.target.value))} placeholder="driving school website kuwait, ..." />
      <div className="text-xs mb-2" style={L}>Arabic</div>
      <input className="input mb-3" dir="rtl" value={form.metaTitle_ar || ''} onChange={(e) => up('metaTitle_ar')(e.target.value)} placeholder="عنوان السيو" />
      <textarea rows={2} className="input resize-none" dir="rtl" value={form.metaDescription_ar || ''} onChange={(e) => up('metaDescription_ar')(e.target.value)} placeholder="وصف السيو" />
    </div>
  );
}
