// URL slugs: lowercase letters, numbers and hyphens only.
// While TYPING: a space becomes a hyphen immediately and the hyphen is kept (so "my new post" works as you type).
export const slugTyping = (v = '') =>
  String(v).toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-').replace(/^-+/, '');

// When saving / leaving the field: also remove hyphens at the start and end.
export const slugFinal = (v = '') => slugTyping(v).replace(/-+$/, '');
