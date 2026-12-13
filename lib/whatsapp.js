import { SITE } from './seo';
// One place for every WhatsApp link: opens the chat with a ready message, so one tap = a conversation.
export const waLink = (text = '') => `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
