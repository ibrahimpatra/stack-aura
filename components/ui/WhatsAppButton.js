import { MessageCircle } from 'lucide-react';
import { waLink } from '../../lib/whatsapp';
import { useT } from '../../lib/i18n';

// Sticky WhatsApp button on every public page: one tap opens the chat with a ready message.
export default function WhatsAppButton() {
  const { t } = useT();
  return (
    <a href={waLink(t('wa.msg'))} target="_blank" rel="noopener noreferrer" aria-label={t('wa.label')} title={t('wa.label')}
      className="fixed flex items-center justify-center"
      style={{ zIndex: 80, insetInlineEnd: 16, bottom: 78, width: 56, height: 56, borderRadius: '50%', background: '#25D366', color: '#fff', boxShadow: '0 8px 24px rgba(0,0,0,.35)', border: '2px solid #fff' }}>
      <MessageCircle size={28} />
    </a>
  );
}
