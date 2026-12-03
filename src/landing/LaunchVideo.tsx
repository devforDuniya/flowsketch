import { motion } from 'framer-motion';

export const LAUNCH_VIDEO_SRC = '/media/flowsketch-launch.mp4';
export const LAUNCH_VIDEO_POSTER = '/media/flowsketch-launch.jpg';

/**
 * The 20-second launch video, recorded from the real editor. It never
 * autoplays (it has a soundtrack), and preload="none" keeps the 3 MB file
 * off the network until someone presses play: only the small poster loads.
 */
export function LaunchVideo() {
  return (
    <section aria-labelledby="video-heading" id="video" className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-8 max-w-2xl">
        <h2 id="video-heading" className="text-3xl font-semibold tracking-tight sm:text-4xl">
          See it in twenty seconds
        </h2>
        <p className="mt-3 text-ink-600 dark:text-ink-300">
          Recorded from the editor itself: a template builds, the flow plays, and 6 × 7 travels down
          a wire as 42 and lands as 49.56.
        </p>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
        className="overflow-hidden rounded-3xl border border-white/60 bg-ink-950 shadow-2xl shadow-ember-900/15 dark:border-white/10"
      >
        <video
          className="block aspect-video w-full"
          src={LAUNCH_VIDEO_SRC}
          poster={LAUNCH_VIDEO_POSTER}
          width={1920}
          height={1080}
          controls
          playsInline
          preload="none"
          aria-label="FlowSketch launch video: a CI/CD template builds itself, the flow plays, and a calculator's 42 flows through a tax script to a display as 49.56"
        >
          <a href={LAUNCH_VIDEO_SRC}>Download the FlowSketch launch video (MP4)</a>
        </video>
      </motion.div>
    </section>
  );
}
