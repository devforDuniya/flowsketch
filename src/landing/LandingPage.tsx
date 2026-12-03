import { MotionConfig, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useScrollToHash } from '../app/useScrollToHash';
import { REPO_URL } from '../app/links';
import { FeatureGrid } from './FeatureGrid';
import { HeroDiagram } from './HeroDiagram';
import { HERO_BUILD_SECONDS } from './heroGraph';
import { HowItWorks } from './HowItWorks';
import { LaunchVideo } from './LaunchVideo';
import { LiquidBackground } from './LiquidBackground';
import { ShortcutShowcase } from './ShortcutShowcase';
import { SiteFooter } from './SiteFooter';
import { SiteNav } from './SiteNav';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] as const },
});

/**
 * Landing page. MotionConfig reducedMotion="user" makes Framer Motion skip
 * transform animations for users who prefer reduced motion; components with
 * their own loops (background drift, hero particles, scroll scrubbing,
 * keycap demo) check useReducedMotion as well.
 */
export default function LandingPage() {
  useScrollToHash();

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-full overflow-x-clip bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-100">
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-ink-900 focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:outline-2 focus:outline-ember-600"
        >
          Skip to content
        </a>
        <LiquidBackground />
        <SiteNav />

        <main id="main">
          <section
            aria-labelledby="hero-heading"
            className="mx-auto max-w-6xl px-6 pt-16 pb-24 sm:pt-24"
          >
            <div className="mx-auto max-w-3xl text-center">
              <motion.p
                {...rise(0)}
                className="mb-4 inline-flex items-center gap-2 rounded-full border border-ember-200 bg-white/60 px-3 py-1 text-xs font-medium text-ember-700 backdrop-blur dark:border-ember-500/30 dark:bg-ink-900/50 dark:text-ember-300"
              >
                <span className="size-1.5 rounded-full bg-ember-500" aria-hidden="true" />
                SVG diagram editor · no diagram libraries
              </motion.p>
              <motion.h1
                {...rise(0.08)}
                id="hero-heading"
                className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
              >
                Sketch flows{' '}
                <span className="bg-gradient-to-r from-ember-600 via-ember-500 to-plum-600 bg-clip-text text-transparent dark:from-ember-400 dark:via-saffron-300 dark:to-lagoon-300">
                  that move.
                </span>
              </motion.h1>
              <motion.p
                {...rise(0.16)}
                className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-ink-600 dark:text-ink-300"
              >
                FlowSketch is a browser diagram editor built from scratch on SVG: curved edges, pan
                and zoom, undo that understands gestures, one-key auto-layout, and flows you can
                press play on.
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
              className="mx-auto mt-12 max-w-5xl rounded-3xl border border-white/60 bg-white/50 p-4 shadow-2xl shadow-ember-900/10 backdrop-blur-2xl sm:p-8 dark:border-white/10 dark:bg-ink-900/40 reduced-transparency:bg-white dark:reduced-transparency:bg-ink-900"
            >
              <HeroDiagram />
            </motion.div>

            {/* The call to action arrives once the diagram has drawn itself. */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: HERO_BUILD_SECONDS * 0.7,
                ease: [0.2, 0.8, 0.2, 1],
              }}
              className="mt-10 flex flex-wrap items-center justify-center gap-3"
            >
              <Link
                to="/editor"
                className="rounded-2xl bg-ember-600 px-6 py-3 text-base font-semibold text-white shadow-xl shadow-ember-600/30 transition hover:-translate-y-0.5 hover:bg-ember-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-600"
              >
                Open editor
              </Link>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="rounded-2xl border border-ink-900/10 bg-white/60 px-6 py-3 text-base font-semibold backdrop-blur transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-600 dark:border-white/15 dark:bg-ink-900/50 dark:hover:bg-ink-900"
              >
                View source on GitHub
              </a>
            </motion.div>
          </section>

          <LaunchVideo />
          <FeatureGrid />
          <HowItWorks />
          <ShortcutShowcase />

          <section aria-labelledby="cta-heading" className="mx-auto max-w-6xl px-6 py-24">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.7 }}
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ember-600 via-ember-700 to-ink-900 px-8 py-14 text-center text-white shadow-2xl shadow-ember-600/30"
            >
              <h2 id="cta-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Your next diagram is one double-click away.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-ember-100">
                No sign-up. Your work saves in this browser, and exports to SVG, PNG or JSON
                whenever you need it.
              </p>
              <Link
                to="/editor"
                className="mt-8 inline-block rounded-2xl bg-white px-6 py-3 font-semibold text-ember-700 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Open editor
              </Link>
            </motion.div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
