import next from 'eslint-config-next';
// React-compiler-style rules from eslint-config-next 16 are advisory here (they flag long-standing, working patterns).
const advisory = Object.fromEntries(['react-hooks/set-state-in-effect', 'react-hooks/static-components', 'react-hooks/immutability', 'react-hooks/purity', 'react-hooks/refs'].map((r) => [r, 'warn']));
export default [...next, { rules: advisory }, { ignores: ['.next/**', 'node_modules/**', 'scripts/**'] }];
