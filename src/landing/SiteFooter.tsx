import { Link } from 'react-router-dom';
import { GITHUB_PROFILE_URL, LINKEDIN_URL, PORTFOLIO_URL, REPO_URL } from '../app/links';

const footerLink =
  'rounded text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-300 dark:hover:text-white';

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-6xl px-6 pt-8 pb-12">
      <div className="flex flex-col gap-4 border-t border-slate-900/10 pt-8 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-white/10">
        <p className="text-slate-600 dark:text-slate-300">
          Built by Nishant Prabhat ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer" className={footerLink}>
            MIT-licensed source
          </a>
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noreferrer" className={footerLink}>
              GitHub
            </a>
          </li>
          <li>
            <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className={footerLink}>
              Portfolio
            </a>
          </li>
          <li>
            <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className={footerLink}>
              LinkedIn
            </a>
          </li>
          <li>
            <Link to="/editor" className={footerLink}>
              Editor
            </Link>
          </li>
          <li>
            <Link to="/architecture" className={footerLink}>
              Architecture
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
