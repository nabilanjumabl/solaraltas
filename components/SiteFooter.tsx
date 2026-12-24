// Shared footer with real destinations only. No placeholder "#" links and
// no social profiles until real accounts exist.

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Solar Calculator', href: '/cities' },
      { label: 'Solar Data', href: '/states' },
      { label: 'Compare Cities', href: '/compare' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Solar Panel Recycling', href: '/blog/solar-panel-recycling' },
      { label: 'Solar Panel Cleaning', href: '/blog/solar-panel-cleaning-guide' },
      { label: 'Solar Battery Guide', href: '/blog/solar-battery-guide' },
      { label: 'Plug-In Solar Panels', href: '/blog/plug-in-solar-panels' },
      { label: 'All Cities', href: '/cities' },
      { label: 'All States', href: '/states' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About Us', href: '/about' },
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
]

export default function SiteFooter() {
  return (
    <footer className="bg-slate-950 px-6 py-12 border-t border-slate-800">
      <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-3 gap-8 text-sm text-slate-400 mb-10">
        {COLUMNS.map(col => (
          <div key={col.title}>
            <h3 className="font-bold text-white mb-3">{col.title}</h3>
            <ul className="space-y-2">
              {col.links.map(l => (
                <li key={l.label}>
                  <a href={l.href} className="hover:text-white transition">{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-6xl mx-auto pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
        © 2026 SolarAtlas · Data sourced from NREL · No signup required
      </div>
    </footer>
  )
}
