import { useEffect, useState } from 'react';
import TechMarquee from './TechMarquee';

// The moving technology strip used on every page. Shows the default list at once, then your own list from the admin.
let cache = null;
export default function SiteTechMarquee() {
  const [techs, setTechs] = useState(cache);
  useEffect(() => {
    if (cache) return undefined;
    let off = false;
    fetch('/api/technologies').then((r) => (r.ok ? r.json() : null)).then((d) => { if (!off && d?.technologies?.length) { cache = d.technologies; setTechs(cache); } }).catch(() => {});
    return () => { off = true; };
  }, []);
  return <TechMarquee technologies={techs} />;
}
