// Turns Firebase's short error codes into plain instructions.
export function explainFirebaseError(err) {
  const code = err?.code || '';
  const msg = err?.message || String(err);
  if (code.includes('permission-denied') || /insufficient permissions/i.test(msg)) {
    return [
      'Firebase blocked this action (permission-denied).',
      '',
      'Most likely the Firestore rules in your Firebase project are not the ones from this project, or you are not logged in.',
      'Fix: Firebase Console → Firestore Database → Rules → paste the contents of firestore.rules (in the project) → Publish.',
      '',
      'Then open Admin → System check: it tests login, reading, saving and uploads and tells you exactly which one fails.',
    ].join('\n');
  }
  if (code.includes('unauthenticated')) return 'You are not logged in. Please log in again.';
  if (code.includes('unavailable') || code.includes('network')) return 'Could not reach Firebase. Check your internet and try again.';
  if (code.includes('storage/unauthorized')) return 'Firebase Storage blocked the upload. Publish storage.rules (Console → Storage → Rules) and make sure you are logged in.';
  return `Save failed: ${msg}`;
}
