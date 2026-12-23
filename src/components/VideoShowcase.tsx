"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ListVideo,
  Play,
  X,
} from "lucide-react";
import { SocialIcon } from "./SocialIcon";
import { VerifiedBadge } from "./VerifiedBadge";
import { embedUrl, playlistEmbedUrl, watchUrl, youtubeThumbnail } from "@/lib/youtube";

export interface VideoItem {
  id: number;
  title: string;
  youtubeId: string;
  kind: string;
  playlistId: string;
  description: string;
  category: string;
  leaderName: string;
  leaderRole: string;
  leaderPhoto: string;
  thumbnailUrl: string;
  duration: string;
  publishedDate: string;
}

interface VideoShowcaseProps {
  videos: VideoItem[];
  channelUrl?: string;
  showEmpty?: boolean;
}

const isPlaylist = (video: VideoItem) => video.kind === "playlist";
const thumbOf = (video: VideoItem) =>
  video.thumbnailUrl || (video.youtubeId ? youtubeThumbnail(video.youtubeId) : "");
const IFRAME_ALLOW = "autoplay; encrypted-media; picture-in-picture; fullscreen";

function Poster({ video }: { video: VideoItem }) {
  const src = thumbOf(video);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className="video-thumb w-full h-full object-cover" />;
  }
  return (
    <span className="w-full h-full flex items-center justify-center bg-[var(--c-ink)] text-[var(--c-on-ink)]">
      <ListVideo className="w-14 h-14 opacity-60" aria-hidden="true" />
    </span>
  );
}

function LeaderAvatar({ name, photo, size = "w-9 h-9" }: { name: string; photo: string; size?: string }) {
  return (
    <span className="relative inline-flex shrink-0">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo}
          alt=""
          loading="lazy"
          className={`${size} rounded-full object-cover object-top border-2 border-[var(--c-brand)]`}
        />
      ) : (
        <span
          className={`${size} rounded-full bg-[var(--c-ink)] text-[var(--c-on-ink)] font-display text-sm flex items-center justify-center`}
          aria-hidden="true"
        >
          {name.trim().slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function LeaderLine({ video, size }: { video: VideoItem; size?: string }) {
  if (!video.leaderName) return null;
  return (
    <span className="flex items-center gap-3 min-w-0">
      <LeaderAvatar name={video.leaderName} photo={video.leaderPhoto} size={size} />
      <span className="min-w-0 flex flex-col">
        <span className="text-sm font-bold text-[var(--c-text)] truncate">
          {video.leaderName}
          <VerifiedBadge size="sm" className="inline-flex ms-1.5 align-middle" label={`Verified · ${video.leaderName}`} />
        </span>
        {video.leaderRole && (
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--c-accent2-deep)] truncate">
            {video.leaderRole}
          </span>
        )}
      </span>
    </span>
  );
}

function PlayBadge({ large = false }: { large?: boolean }) {
  return (
    <span
      className={`${
        large ? "w-20 h-20" : "w-16 h-16"
      } rounded-full bg-[var(--c-brand)] text-[var(--c-on-brand)] flex items-center justify-center shadow-xl transition-transform duration-300 group-hover:scale-110`}
    >
      <Play className={`${large ? "w-8 h-8" : "w-6 h-6"} ml-0.5 fill-current`} aria-hidden="true" />
    </span>
  );
}

function VideoCard({ video, onPromote }: { video: VideoItem; onPromote: () => void }) {
  return (
    <button
      type="button"
      onClick={onPromote}
      aria-label={`Play ${isPlaylist(video) ? "playlist" : "video"} in the main player: ${video.title}`}
      className="video-card group flex flex-col w-full h-full text-left bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] transition-all duration-300 hover:-translate-y-1 shadow-[0_6px_24px_rgba(0,0,0,0.06)]"
    >
      <span className="relative block aspect-video overflow-hidden bg-[var(--c-ink)]">
        <Poster video={video} />
        <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
        <span className="absolute inset-0 flex items-center justify-center">
          <PlayBadge />
        </span>
        <span className="absolute top-3 left-3 px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
          {video.category}
        </span>
        {isPlaylist(video) && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 bg-black/75 text-white text-[10px] font-extrabold uppercase tracking-[0.16em]">
            <ListVideo className="w-3.5 h-3.5" aria-hidden="true" />
            Playlist
          </span>
        )}
        {video.duration && (
          <span className="absolute bottom-3 right-3 px-2 py-0.5 bg-black/75 text-white text-[11px] font-bold">
            {video.duration}
          </span>
        )}
      </span>
      <span className="flex flex-col flex-1 p-5">
        <span className="font-display text-xl uppercase leading-snug text-[var(--c-text)] group-hover:text-[var(--c-brand-paper)] transition-colors line-clamp-3">
          {video.title}
        </span>
        <span className="mt-auto pt-4">
          <span className="flex items-center gap-3 pt-4 border-t border-[var(--c-hairline)]">
            {video.leaderName ? (
              <LeaderLine video={video} />
            ) : (
              <span className="text-xs font-semibold text-[var(--c-muted)]">
                {video.publishedDate || video.category}
              </span>
            )}
          </span>
        </span>
      </span>
    </button>
  );
}

export function VideoShowcase({ videos, channelUrl, showEmpty = true }: VideoShowcaseProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [playlistStart, setPlaylistStart] = useState<number | null>(null);
  const [edge, setEdge] = useState({ start: true, end: true });
  const mainRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // The first (lowest Order) video is the default main player; clicking any
  // slider card promotes it here, and the previous main goes into the slider.
  const main = videos.find((video) => video.id === activeId) || videos[0];
  const rest = main ? videos.filter((video) => video.id !== main.id) : [];
  const playable = videos.filter((video) => !isPlaylist(video) && video.youtubeId);
  const queue =
    playlistStart !== null
      ? [...playable.slice(playlistStart), ...playable.slice(0, playlistStart)]
      : [];
  const overlayOpen = playlistStart !== null && queue.length > 0;

  const promote = useCallback((id: number) => {
    setActiveId(id);
    setPlaying(true);
    setPlaylistStart(null);
    mainRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const closeOverlay = useCallback(() => setPlaylistStart(null), []);

  const updateEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    const position = Math.abs(track.scrollLeft);
    setEdge({ start: position <= 4, end: position >= max - 4 });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const frame = requestAnimationFrame(updateEdges);
    track.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [updateEdges, rest.length]);

  useEffect(() => {
    if (!overlayOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeOverlay();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [overlayOpen, closeOverlay]);

  const slide = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const rtl = document.documentElement.dir === "rtl";
    track.scrollBy({
      left: direction * (rtl ? -1 : 1) * track.clientWidth * 0.9,
      behavior: "smooth",
    });
  };

  if (!main) {
    if (!showEmpty) return null;
    return (
      <div className="flex flex-col items-center text-center gap-4 py-14 px-6 bg-[var(--c-paper)] border border-[var(--c-hairline)]">
        <span className="w-16 h-16 rounded-full bg-[var(--c-brand)] text-[var(--c-on-brand)] flex items-center justify-center">
          <Play className="w-6 h-6 ml-0.5 fill-current" aria-hidden="true" />
        </span>
        <h3 className="font-display text-2xl sm:text-3xl font-black uppercase text-[var(--c-text)]">
          Our podcast videos will appear here.
        </h3>
        <p className="text-sm sm:text-base text-[var(--c-muted)] max-w-md leading-relaxed">
          In the meantime, watch the latest conversations on our YouTube channel.
        </p>
        {channelUrl && (
          <a
            href={channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2.5 px-6 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.2em] hover:bg-[var(--c-accent2-deep)] hover:text-[var(--c-on-brand)] transition-colors"
          >
            <SocialIcon platform="youtube" className="w-4 h-4" />
            Visit YouTube Channel
          </a>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Main player — clicking a slider video loads it right here */}
      <div
        ref={mainRef}
        className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start scroll-mt-24"
        data-testid="video-main"
      >
        <div className="lg:col-span-8">
          <div className="relative aspect-video bg-black border border-[var(--c-hairline)] shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
            {playing ? (
              <iframe
                key={main.id}
                src={embedUrl(main, true)}
                title={main.title}
                allow={IFRAME_ALLOW}
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute inset-0 w-full h-full border-0"
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                aria-label={`Play ${isPlaylist(main) ? "playlist" : "video"}: ${main.title}`}
                className="video-main-play group absolute inset-0 w-full h-full"
              >
                <Poster video={main} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <PlayBadge large />
                </span>
                {main.duration && (
                  <span className="absolute bottom-4 right-4 px-2.5 py-1 bg-black/75 text-white text-xs font-bold">
                    {main.duration}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
          <span className="self-start px-2.5 py-1 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold uppercase tracking-[0.16em]">
            {main.category}
          </span>
          <h3
            className="font-display text-2xl sm:text-3xl font-black uppercase leading-tight text-[var(--c-text)]"
            data-testid="video-main-title"
          >
            {main.title}
          </h3>
          {main.leaderName && <LeaderLine video={main} size="w-11 h-11" />}
          {main.description && (
            <p className="text-sm sm:text-base text-[var(--c-muted)] leading-relaxed line-clamp-6">
              {main.description}
            </p>
          )}
          {main.publishedDate && (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--c-muted)]">
              {main.publishedDate}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {playable.length > 1 && (
              <button
                type="button"
                data-testid="play-all"
                onClick={() => setPlaylistStart(0)}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-accent2-deep)] hover:text-[var(--c-on-brand)] transition-colors"
              >
                <ListVideo className="w-4 h-4" aria-hidden="true" />
                Play all
                <span className="opacity-80">{playable.length}</span>
              </button>
            )}
            <a
              href={watchUrl(main)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 border border-[var(--c-hairline-strong)] text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)] hover:border-[var(--c-brand)] transition-colors"
            >
              Watch on YouTube
              <ExternalLink className="w-3.5 h-3.5 text-[var(--c-brand)]" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      {/* Slider: every other video. Click → the video moves into the main player above. */}
      {rest.length > 0 && (
        <div
          className="mt-14"
          role="region"
          aria-roledescription="carousel"
          aria-label="More podcast videos"
          data-testid="video-slider"
        >
          <div className="flex items-end justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <span className="eyebrow-rule">More Videos</span>
              <span className="text-xs font-bold text-[var(--c-muted)]">{rest.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous videos"
                disabled={edge.start}
                onClick={() => slide(-1)}
                className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-5 h-5 flip-rtl" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next videos"
                disabled={edge.end}
                onClick={() => slide(1)}
                className="rounded-full w-10 h-10 flex items-center justify-center border border-[var(--c-hairline-strong)] text-[var(--c-text)] hover:border-[var(--c-brand)] hover:text-[var(--c-brand-paper)] disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-5 h-5 flip-rtl" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={trackRef}
            className="video-track flex gap-5 overflow-x-auto snap-x snap-mandatory pt-2 pb-5 -mx-1 px-1"
          >
            {rest.map((video) => (
              <div
                key={video.id}
                className="snap-start shrink-0 basis-[86%] sm:basis-[47%] lg:basis-[31.8%]"
              >
                <VideoCard video={video} onPromote={() => promote(video.id)} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Playlist option: one continuous player for all our videos */}
      {overlayOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Podcast Playlist"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeOverlay();
          }}
        >
          <div className="relative w-full max-w-4xl bg-[var(--c-surface)] border border-[var(--c-hairline)] shadow-2xl max-h-[94vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 px-5 py-3 border-b border-[var(--c-hairline)]">
              <span className="eyebrow-rule">
                Playlist
                <span className="ms-2 opacity-80">{queue.length}</span>
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={closeOverlay}
                aria-label="Close video"
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full bg-[var(--c-ink)] text-[var(--c-on-ink)] hover:bg-[var(--c-brand)] hover:text-[var(--c-on-brand)] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="aspect-video bg-black">
              <iframe
                key={`playlist-${playlistStart}`}
                src={playlistEmbedUrl(queue.map((video) => video.youtubeId), true)}
                title="Podcast Playlist"
                allow={IFRAME_ALLOW}
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full border-0"
              />
            </div>

            <div className="p-5 sm:p-7">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--c-muted)] mb-3">
                In this playlist
              </div>
              <ol className="max-h-60 overflow-y-auto divide-y divide-[var(--c-hairline)] border border-[var(--c-hairline)]">
                {playable.map((video, index) => (
                  <li key={video.id}>
                    <button
                      type="button"
                      data-testid="playlist-item"
                      aria-current={playlistStart === index ? "true" : undefined}
                      onClick={() => setPlaylistStart(index)}
                      className={`rounded-none w-full flex items-center gap-4 px-4 py-3 text-left transition-colors ${
                        playlistStart === index
                          ? "bg-[var(--c-paper-alt)]"
                          : "hover:bg-[var(--c-paper-alt)]"
                      }`}
                    >
                      <span className="w-6 font-display text-lg text-[var(--c-brand-paper)]">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 text-sm font-semibold text-[var(--c-text)] truncate">
                        {video.title}
                      </span>
                      {video.duration && (
                        <span className="text-xs font-semibold text-[var(--c-muted)]">
                          {video.duration}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
