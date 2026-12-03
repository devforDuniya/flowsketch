import { useEffect, useMemo, useRef } from 'react';
import { themeStore } from '../app/themeStore';
import type { Id } from '../model/types';
import { widgetDocument } from './apps';
import { widgetRuntime } from './instance';
import { messageToWidget, parseWidgetMessage, type MessageToWidget } from './protocol';
import type { WidgetSpec } from './types';
import { checkEmbedUrl } from './urlPolicy';

/**
 * sandbox for srcdoc apps: scripts only, so the document has an opaque
 * origin and can't touch the editor. Custom apps may also show dialogs,
 * submit forms and open links in new tabs.
 */
const SANDBOX: Record<'builtin' | 'custom' | 'url', string> = {
  builtin: 'allow-scripts',
  custom: 'allow-scripts allow-forms allow-modals allow-popups',
  // A third-party page keeps its own origin (it's never ours: see urlPolicy),
  // which many sites need for cookies and storage.
  url: 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox',
};

/**
 * An iframe widget plus its bridge to the runtime: messages from the frame
 * are trusted only if they come from this frame's own window (and, for web
 * pages, from that page's origin), are well-formed protocol messages, and
 * carry sendable values. Inputs wait until the frame says it's ready.
 */
export function WidgetFrame({
  nodeId,
  spec,
  title,
}: {
  nodeId: Id;
  spec: WidgetSpec;
  title: string;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const srcDoc = useMemo(() => widgetDocument(spec), [spec]);
  const embed = spec.type === 'url' ? checkEmbedUrl(spec.url ?? '', window.location.origin) : null;
  const pageOrigin = embed?.ok ? embed.url.origin : null;
  const src = embed?.ok ? embed.url.href : undefined;

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || (spec.type === 'url' && !pageOrigin)) return;
    // srcdoc frames have an opaque origin, which can only be addressed as '*';
    // we still only ever post to this frame's own window.
    const targetOrigin = pageOrigin ?? '*';
    let ready = false;
    let pending: MessageToWidget | null = null;
    const post = (message: MessageToWidget) => {
      frame.contentWindow?.postMessage(messageToWidget(message), targetOrigin);
    };
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      if (pageOrigin && event.origin !== pageOrigin) return;
      const message = parseWidgetMessage(event.data);
      if (!message) return;
      if (message.type === 'ready') {
        ready = true;
        post({ type: 'theme', theme: themeStore.getState().resolved });
        if (pending) post(pending);
        pending = null;
      } else {
        widgetRuntime.emit(nodeId, message.value);
      }
    };
    window.addEventListener('message', onMessage);
    const unregister = widgetRuntime.register(nodeId, (value, inputs) => {
      const message: MessageToWidget = { type: 'input', value, inputs };
      if (ready) post(message);
      else pending = message;
    });
    const unsubscribeTheme = themeStore.subscribe((state, previous) => {
      if (ready && state.resolved !== previous.resolved)
        post({ type: 'theme', theme: state.resolved });
    });
    return () => {
      window.removeEventListener('message', onMessage);
      unregister();
      unsubscribeTheme();
    };
  }, [nodeId, srcDoc, src, pageOrigin, spec.type]);

  if (embed && !embed.ok) {
    return (
      <div className="grid h-full place-items-center p-4 text-center text-sm text-red-700 dark:text-red-300">
        {embed.error}
      </div>
    );
  }

  return (
    <iframe
      ref={frameRef}
      title={title}
      className="block h-full w-full border-0 bg-white dark:bg-slate-950"
      sandbox={
        spec.type === 'url' ? SANDBOX.url : spec.type === 'html' ? SANDBOX.custom : SANDBOX.builtin
      }
      referrerPolicy="strict-origin-when-cross-origin"
      // Only third-party pages load lazily. Apps must start even off-screen:
      // a Number widget out of view still has to emit its starting value.
      loading={spec.type === 'url' ? 'lazy' : undefined}
      {...(src ? { src } : { srcDoc: srcDoc ?? '' })}
    />
  );
}
