import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

const icon = (path: ReactNode) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {path}
  </svg>
);

const FEATURES: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: 'Hand-written geometry',
    body: 'Screen↔world transforms, zoom that keeps the point under your cursor fixed, exact Bézier bounds. No diagram library underneath.',
    icon: icon(<path d="M3 21c4-10 14-8 18-18M3 21h4M3 21v-4" />),
  },
  {
    title: 'One undo step per gesture',
    body: 'Every edit is an Immer patch. A whole drag, layout or template insert is a single transaction, so undo does what you expect.',
    icon: icon(<path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" />),
  },
  {
    title: 'Animated auto-layout',
    body: 'Tidy up runs a layered layout from scratch: cycle removal, longest-path layers and barycenter crossing reduction.',
    icon: icon(
      <>
        <rect x="3" y="4" width="6" height="5" rx="1" />
        <rect x="15" y="4" width="6" height="5" rx="1" />
        <rect x="9" y="15" width="6" height="5" rx="1" />
        <path d="M6 9v2h12V9M12 11v4" />
      </>,
    ),
  },
  {
    title: 'Flow playback',
    body: 'Watch a process run: particles travel every edge at constant speed using arc-length parameterisation.',
    icon: icon(<path d="M7 4.5v15l12-7.5z" />),
  },
  {
    title: 'Canvas minimap',
    body: 'A devicePixelRatio-sharp overview drawn on <canvas>. It redraws only when something changes: no idle loop.',
    icon: icon(
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <rect x="11" y="9" width="7" height="6" rx="1" />
      </>,
    ),
  },
  {
    title: 'Export anywhere',
    body: 'Autosaves as you go. Export standalone SVG, 2× PNG or versioned JSON; imports are validated with clear errors.',
    icon: icon(<path d="M12 3v12M7 10l5 5 5-5M5 21h14" />),
  },
  {
    title: 'Live widgets & data flow',
    body: 'Drop in a calculator, script, chart or any app in a sandboxed iframe, wire them together, and watch values travel along the edges.',
    icon: icon(
      <>
        <rect x="3" y="3" width="8" height="8" rx="2" />
        <rect x="13" y="13" width="8" height="8" rx="2" />
        <path d="M11 7h3a3 3 0 0 1 3 3v3" />
      </>,
    ),
  },
  {
    title: 'Accessible by default',
    body: 'Keyboard-reachable nodes, screen-reader announcements, contrast-tested colours, and reduced-motion support.',
    icon: icon(
      <>
        <circle cx="12" cy="4.5" r="1.5" />
        <path d="M5 8h14M12 8v6M8 21l4-7 4 7" />
      </>,
    ),
  },
];

/** Each card takes the next accent from the palette, so the grid reads as a set, not a stamp. */
const ACCENTS = [
  {
    icon: 'bg-ember-500/10 text-ember-600 dark:text-ember-300',
    card: 'hover:border-ember-300 dark:hover:border-ember-500/50',
  },
  {
    icon: 'bg-lagoon-500/10 text-lagoon-600 dark:text-lagoon-300',
    card: 'hover:border-lagoon-300 dark:hover:border-lagoon-500/50',
  },
  {
    icon: 'bg-saffron-500/15 text-saffron-700 dark:text-saffron-300',
    card: 'hover:border-saffron-300 dark:hover:border-saffron-500/50',
  },
  {
    icon: 'bg-plum-500/10 text-plum-600 dark:text-plum-300',
    card: 'hover:border-plum-300 dark:hover:border-plum-500/50',
  },
];

export function FeatureGrid() {
  return (
    <section
      id="features"
      aria-labelledby="features-heading"
      className="mx-auto max-w-6xl px-6 py-24"
    >
      <div className="mb-12 max-w-2xl">
        <h2 id="features-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Built from first principles
        </h2>
        <p className="mt-3 text-ink-600 dark:text-ink-300">
          Rendering, hit-testing, pan and zoom, edge geometry, layout and animation are all
          hand-written, and covered by hundreds of unit and end-to-end tests.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature, i) => (
          <motion.li
            key={feature.title}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: (i % 4) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
            className={`group rounded-2xl border border-white/60 bg-white/55 p-5 shadow-lg shadow-ink-900/5 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-ink-900/50 reduced-transparency:bg-white dark:reduced-transparency:bg-ink-900 ${ACCENTS[i % ACCENTS.length]?.card ?? ''}`}
          >
            <div
              className={`mb-4 grid size-10 place-items-center rounded-xl transition-transform group-hover:-rotate-6 ${ACCENTS[i % ACCENTS.length]?.icon ?? ''}`}
            >
              {feature.icon}
            </div>
            <h3 className="mb-1.5 font-semibold">{feature.title}</h3>
            <p className="text-sm text-ink-600 dark:text-ink-300">{feature.body}</p>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}
