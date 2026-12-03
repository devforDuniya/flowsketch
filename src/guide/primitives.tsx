import { useReducedMotion } from 'framer-motion';
import { createContext, useContext, useId, type ReactNode } from 'react';
import { highlight } from './highlight';
import { TONES, type Tone } from './tones';

const DiagramIds = createContext({ arrow: 'arrow', glow: 'glow', still: false });

/**
 * A figure holding one SVG diagram. The aria-label is the diagram's text
 * alternative: every diagram in the guide is described in words too.
 */
export function Diagram({
  label,
  viewBox,
  caption,
  children,
}: {
  label: string;
  viewBox: string;
  caption?: string;
  children: ReactNode;
}) {
  const id = useId();
  const still = useReducedMotion() ?? false;
  const ids = { arrow: `${id}-arrow`, glow: `${id}-glow`, still };
  return (
    <figure className="my-8 overflow-x-auto rounded-3xl border border-slate-900/10 bg-white/70 p-4 shadow-xl shadow-slate-900/5 backdrop-blur-xl sm:p-6 dark:border-white/10 dark:bg-slate-900/60 reduced-transparency:bg-white dark:reduced-transparency:bg-slate-900">
      <svg
        viewBox={viewBox}
        role="img"
        aria-label={label}
        className="mx-auto h-auto w-full min-w-[34rem] overflow-visible font-sans"
      >
        <defs>
          <marker
            id={ids.arrow}
            viewBox="0 0 10 10"
            refX={10}
            refY={5}
            markerWidth={7}
            markerHeight={7}
            markerUnits="userSpaceOnUse"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" className="fill-slate-400 dark:fill-slate-500" />
          </marker>
          <filter id={ids.glow} x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <DiagramIds.Provider value={ids}>{children}</DiagramIds.Provider>
      </svg>
      {caption && (
        <figcaption className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/** A labelled box: a module, a store, a widget… */
export function Box({
  x,
  y,
  w,
  h,
  title,
  sub,
  tone = 'slate',
  mono = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  tone?: Tone;
  mono?: boolean;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} strokeWidth={1.5} className={TONES[tone]} />
      <text
        x={x + w / 2}
        y={sub ? y + h / 2 - 8 : y + h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className={`fill-slate-800 text-[13px] font-semibold dark:fill-slate-100 ${mono ? 'font-mono' : ''}`}
      >
        {title}
      </text>
      {sub && (
        <text
          x={x + w / 2}
          y={y + h / 2 + 10}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-slate-500 text-[11px] dark:fill-slate-400"
        >
          {sub}
        </text>
      )}
    </g>
  );
}

/**
 * An arrow along a path. With `flow`, a glowing particle travels it on a
 * loop (SVG animateMotion: no JavaScript per frame); reduced motion keeps it still.
 */
export function Arrow({
  d,
  flow = false,
  delay = 0,
  duration = 2.4,
  dashed = false,
  label,
  labelAt,
}: {
  d: string;
  flow?: boolean;
  delay?: number;
  duration?: number;
  dashed?: boolean;
  label?: string;
  labelAt?: { x: number; y: number };
}) {
  const ids = useContext(DiagramIds);
  return (
    <g>
      <path
        d={d}
        fill="none"
        strokeWidth={1.75}
        strokeDasharray={dashed ? '5 5' : undefined}
        markerEnd={`url(#${ids.arrow})`}
        className="stroke-slate-400 dark:stroke-slate-500"
      />
      {flow && !ids.still && (
        <circle r={4.5} className="fill-indigo-500" filter={`url(#${ids.glow})`} opacity={0}>
          <animate
            attributeName="opacity"
            values="0;1;1;0"
            keyTimes="0;0.1;0.85;1"
            dur={`${duration}s`}
            begin={`${delay}s`}
            repeatCount="indefinite"
          />
          <animateMotion
            dur={`${duration}s`}
            begin={`${delay}s`}
            repeatCount="indefinite"
            path={d}
          />
        </circle>
      )}
      {label && labelAt && (
        <g>
          <rect
            x={labelAt.x - label.length * 3.4 - 8}
            y={labelAt.y - 11}
            width={label.length * 6.8 + 16}
            height={22}
            rx={11}
            className="fill-white stroke-indigo-300 dark:fill-slate-900 dark:stroke-indigo-500/60"
          />
          <text
            x={labelAt.x}
            y={labelAt.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-indigo-700 font-mono text-[11px] font-semibold dark:fill-indigo-300"
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/** Free text inside a diagram. */
export function Note({
  x,
  y,
  children,
  anchor = 'middle',
}: {
  x: number;
  y: number;
  children: string;
  anchor?: 'start' | 'middle' | 'end';
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="central"
      className="fill-slate-500 text-[11px] dark:fill-slate-400"
    >
      {children}
    </text>
  );
}

/** A highlighted code snippet with an optional file/context title. */
export function Code({ children, title }: { children: string; title?: string }) {
  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-slate-900/10 bg-slate-950 shadow-lg dark:border-white/10">
      {title && (
        <figcaption className="border-b border-white/10 px-4 py-2 font-mono text-xs text-slate-400">
          {title}
        </figcaption>
      )}
      <pre className="m-0 overflow-x-auto p-4 text-[13px] leading-relaxed text-slate-200">
        <code dangerouslySetInnerHTML={{ __html: highlight(children.trim()) }} />
      </pre>
    </figure>
  );
}

/** A short "key idea" callout. */
export function KeyIdea({ children }: { children: ReactNode }) {
  return (
    <aside className="my-6 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-5 py-4 text-[15px] text-indigo-950 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-100">
      <p className="mb-1 text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-300">
        Key idea
      </p>
      {children}
    </aside>
  );
}
