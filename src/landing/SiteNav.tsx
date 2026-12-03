import { Link } from 'react-router-dom';
import { REPO_URL } from '../app/links';
import { LogoMark } from '../editor/ui/icons';
import { ThemeToggle } from '../editor/ui/ThemeToggle';

const navLink =
  'rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-900/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 dark:text-slate-200 dark:hover:bg-white/10';

export function SiteNav() {
  return (
    <header className="sticky top-0 z-20 px-4 pt-3">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl border border-white/60 bg-white/60 px-3 py-2 shadow-lg shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/60 reduced-transparency:bg-white dark:reduced-transparency:bg-slate-900"
      >
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-indigo-600"
        >
          <LogoMark />
          FlowSketch
        </Link>
        <div className="hidden items-center sm:flex">
          <a href="/#features" className={navLink}>
            Features
          </a>
          <a href="/#how-it-works" className={navLink}>
            How it works
          </a>
          <a href="/#shortcuts" className={navLink}>
            Shortcuts
          </a>
          <Link to="/architecture" className={navLink}>
            Architecture
          </Link>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={navLink}>
            GitHub
          </a>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Link
            to="/editor"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            Open editor
          </Link>
        </div>
      </nav>
    </header>
  );
}
