import { AdventDay } from './calendar/types';
import styles from './App.module.scss';

export default function MediaContent({ media }: { media: AdventDay['media'] }) {
  if (!media.videoId) return null;

  return (
    <div className={styles.player}>
      <iframe
        key={media.videoId}
        title={`YouTube: ${media.label}`}
        src={`https://www.youtube.com/embed/${encodeURIComponent(media.videoId)}`}
        width="100%"
        allow="encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
      <a
        className={styles.textLink}
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(media.videoId)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Открыть на YouTube
      </a>
    </div>
  );
}
