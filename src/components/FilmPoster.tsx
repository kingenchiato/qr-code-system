export function FilmPoster({ tone, duration }: { tone: number; duration: string }) {
  return (
    <div className={`film tone-${tone % 5}`} aria-hidden="true">
      <span className="film-play" />
      <span className="film-time">{duration}</span>
    </div>
  );
}
