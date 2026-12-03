import { MotionConfig, motion, useScroll, useSpring } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useScrollToHash } from '../app/useScrollToHash';
import { LiquidBackground } from '../landing/LiquidBackground';
import { SiteFooter } from '../landing/SiteFooter';
import { SiteNav } from '../landing/SiteNav';
import { CHAPTERS } from './chapters';

/** Highlights the chapter currently in the middle of the viewport. */
function useActiveChapter(): string {
  const [active, setActive] = useState(CHAPTERS[0]?.id ?? '');
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        const first = visible[0];
        if (first) setActive(first.target.id);
      },
      { rootMargin: '-35% 0px -60% 0px' },
    );
    for (const chapter of CHAPTERS) {
      const element = document.getElementById(chapter.id);
      if (element) observer.observe(element);
    }
    return () => {
      observer.disconnect();
    };
  }, []);
  return active;
}

function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-30 h-1 origin-left bg-gradient-to-r from-indigo-500 via-fuchsia-500 to-cyan-400"
      style={{ scaleX }}
    />
  );
}

/**
 * "How FlowSketch works": an illustrated tour of the architecture, chapter
 * by chapter. Diagrams are SVG with gently flowing particles (still under
 * reduced motion), and each has a text alternative.
 */
export default function GuidePage() {
  const active = useActiveChapter();
  useScrollToHash();
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-full overflow-x-clip bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <a
          href="#guide-content"
          className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:outline-2 focus:outline-indigo-600"
        >
          Skip to content
        </a>
        <ReadingProgress />
        <LiquidBackground />
        <SiteNav />

        <header className="mx-auto max-w-4xl px-6 pt-16 pb-10 text-center sm:pt-20">
          <p className="mb-3 text-sm font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
            Architecture guide
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            How FlowSketch works
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-pretty text-slate-600 dark:text-slate-300">
            A tour of what happens under the hood, from pan-and-zoom math to live widgets passing
            values between sandboxed iframes. High level, with a diagram for every idea and code
            only where it helps.
          </p>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {CHAPTERS.length} chapters · about 15 minutes
          </p>
        </header>

        <div className="mx-auto grid max-w-6xl gap-10 px-6 pb-16 lg:grid-cols-[15rem_1fr]">
          <nav aria-label="Chapters" className="hidden lg:block">
            <ol className="sticky top-24 space-y-1 text-sm">
              {CHAPTERS.map((chapter, i) => (
                <li key={chapter.id}>
                  <a
                    href={`#${chapter.id}`}
                    aria-current={active === chapter.id ? 'true' : undefined}
                    className={`flex gap-2 rounded-lg px-3 py-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                      active === chapter.id
                        ? 'bg-indigo-500/10 font-semibold text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="w-5 shrink-0 tabular-nums text-slate-400">{i + 1}</span>
                    {chapter.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <main id="guide-content" className="guide-prose min-w-0">
            {CHAPTERS.map(({ id, title, summary, Content }, i) => (
              <motion.section
                key={id}
                id={id}
                aria-labelledby={`${id}-title`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                className="scroll-mt-24 border-b border-slate-900/10 py-12 first:pt-0 last:border-0 dark:border-white/10"
              >
                <p className="text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">
                  Chapter {i + 1}
                </p>
                <h2 id={`${id}-title`} className="mt-1 text-3xl font-semibold tracking-tight">
                  {title}
                </h2>
                <p className="mt-2 text-lg text-slate-500 dark:text-slate-400">{summary}</p>
                <Content />
              </motion.section>
            ))}

            <div className="mt-8 rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-fuchsia-500 px-8 py-10 text-center text-white">
              <p className="text-2xl font-semibold">See it for yourself</p>
              <p className="mx-auto mt-2 max-w-lg text-indigo-50">
                Open the editor, press T and pick "Live data flow", then type 6 × 7 = into the
                calculator.
              </p>
              <Link
                to="/editor"
                className="mt-6 inline-block rounded-2xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Open editor
              </Link>
            </div>
          </main>
        </div>
        <SiteFooter />
      </div>
    </MotionConfig>
  );
}
