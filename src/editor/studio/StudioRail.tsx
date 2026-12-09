import { useDocumentStore } from '../../store/documentStore';
import { uiStore } from '../../store/uiStore';
import { addNodeAtCenter } from '../commands';
import { AddNodeIcon } from '../ui/icons';
import { WidgetMenu } from '../../widgets/WidgetMenu';
import { flowTimeline } from '../../widgets/instance';
import { useTimeline } from '../../widgets/timelineHooks';
import { GLASS_SURFACE } from '../ui/glass';
import { ToolbarButton } from '../ui/ToolbarButton';
import { togglePlayback, usePlaybackStore } from './playbackStore';
import { tidyUp } from './tidyUp';

const iconProps = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

const TemplatesIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="3" width="7" height="7" rx="1.5" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" />
    <path d="M17.5 14v7M14 17.5h7" />
  </svg>
);

const TidyIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="4" width="6" height="5" rx="1" />
    <rect x="15" y="4" width="6" height="5" rx="1" />
    <rect x="9" y="15" width="6" height="5" rx="1" />
    <path d="M6 9v2a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9M12 13v2" />
  </svg>
);

const TimelineIcon = () => (
  <svg {...iconProps}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5M12 7v5l3 2" />
  </svg>
);

const PlayIcon = () => (
  <svg {...iconProps}>
    <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />
  </svg>
);

const StopIcon = () => (
  <svg {...iconProps}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" />
  </svg>
);

/**
 * Left-hand rail for the "studio" tools: auto-layout and flow playback
 * . Same glass surface and button component as the
 * main toolbar.
 */
export function StudioRail() {
  const playing = usePlaybackStore((s) => s.schedule !== null);
  const hasNodes = useDocumentStore((s) => s.doc.nodeOrder.length > 0);
  const hasEdges = useDocumentStore((s) => Object.keys(s.doc.edges).length > 0);
  const timelineOpen = useTimeline((s) => s.open);
  return (
    <div className="pointer-events-none flex justify-center sm:absolute sm:top-1/2 sm:left-4 sm:-translate-y-1/2">
      <div
        role="group"
        aria-label="Studio tools"
        className={`pointer-events-auto flex items-center gap-0.5 sm:flex-col rounded-2xl p-1.5 ${GLASS_SURFACE}`}
      >
        <ToolbarButton
          label="Add node"
          onClick={() => {
            addNodeAtCenter();
          }}
        >
          <AddNodeIcon />
        </ToolbarButton>
        <WidgetMenu />
        <ToolbarButton
          label="Templates"
          shortcut="T"
          onClick={() => {
            uiStore.getState().setTemplatesOpen(true);
          }}
        >
          <TemplatesIcon />
        </ToolbarButton>
        <ToolbarButton
          label="Tidy up layout"
          shortcut="L"
          disabled={!hasNodes}
          onClick={() => {
            tidyUp('LR');
          }}
        >
          <TidyIcon />
        </ToolbarButton>
        <ToolbarButton
          label={playing ? 'Stop flow' : 'Play flow'}
          shortcut="P"
          pressed={playing}
          disabled={!playing && !hasEdges}
          onClick={togglePlayback}
        >
          {playing ? <StopIcon /> : <PlayIcon />}
        </ToolbarButton>
        <ToolbarButton
          label="Flow timeline"
          shortcut="H"
          pressed={timelineOpen}
          onClick={() => {
            flowTimeline.setOpen(!timelineOpen);
          }}
        >
          <TimelineIcon />
        </ToolbarButton>
      </div>
      <p aria-live="polite" className="sr-only">
        {playing ? 'Playing the flow' : ''}
      </p>
    </div>
  );
}
