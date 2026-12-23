const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const BARE_PLAYLIST = /^(PL|UU|OL|FL)[A-Za-z0-9_-]{10,60}$/;
const LIST_ID = /^[A-Za-z0-9_-]{13,64}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "youtu.be", "youtube-nocookie.com"]);

export type YouTubeKind = "video" | "playlist";

export interface ParsedYouTubeLink {
  kind: YouTubeKind;
  /** 11-character video ID (may be empty for a playlist-only link). */
  videoId: string;
  /** Playlist ID, empty for a single video. */
  playlistId: string;
}

function toUrl(value: string): URL | null {
  try {
    return new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
}

/** Accepts a watch, youtu.be, shorts, live or embed link — or a bare 11-character ID. */
export function extractYouTubeId(input: string): string | null {
  const value = (input || "").trim();
  if (!value) return null;
  if (VIDEO_ID.test(value)) return value;

  const url = toUrl(value);
  if (!url) return null;
  const host = url.hostname.replace(/^(www|m|music)\./i, "").toLowerCase();
  let id: string | null = null;

  if (host === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      id = match ? match[1] : null;
    }
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/**
 * Understands single videos and playlists:
 *  - https://www.youtube.com/watch?v=ID                → video
 *  - https://www.youtube.com/playlist?list=PL…          → playlist
 *  - https://www.youtube.com/watch?v=ID&list=PL…        → playlist starting at that video
 */
export function parseYouTubeLink(input: string): ParsedYouTubeLink | null {
  const value = (input || "").trim();
  if (!value) return null;
  if (VIDEO_ID.test(value)) return { kind: "video", videoId: value, playlistId: "" };
  if (BARE_PLAYLIST.test(value)) return { kind: "playlist", videoId: "", playlistId: value };

  const url = toUrl(value);
  if (!url) return null;
  const host = url.hostname.replace(/^(www|m|music)\./i, "").toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  const videoId = extractYouTubeId(value) ?? "";
  const candidate = url.searchParams.get("list") ?? "";
  // Auto-generated mixes (RD…), Liked videos and Watch later cannot be embedded.
  const playlistId = LIST_ID.test(candidate) && !/^(RD|LL|WL)/.test(candidate) ? candidate : "";

  if (playlistId) return { kind: "playlist", videoId, playlistId };
  if (videoId) return { kind: "video", videoId, playlistId: "" };
  return null;
}

export interface PlayableLink {
  kind?: string;
  youtubeId: string;
  playlistId?: string;
}

export const youtubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

const PLAYER_PARAMS = "rel=0&modestbranding=1&playsinline=1";

/** Embed URL for a single video or a whole YouTube playlist. */
export function embedUrl(item: PlayableLink, autoplay = true): string {
  const params = `${PLAYER_PARAMS}${autoplay ? "&autoplay=1" : ""}`;
  if (item.kind === "playlist" && item.playlistId) {
    const first = item.youtubeId || "videoseries";
    return `https://www.youtube-nocookie.com/embed/${first}?list=${item.playlistId}&${params}`;
  }
  return `https://www.youtube-nocookie.com/embed/${item.youtubeId}?${params}`;
}

/** Plays several videos back-to-back inside one player. */
export function playlistEmbedUrl(ids: string[], autoplay = true): string {
  const [first, ...rest] = ids;
  const params = `${PLAYER_PARAMS}${autoplay ? "&autoplay=1" : ""}`;
  const queue = rest.length ? `&playlist=${rest.join(",")}` : "";
  return `https://www.youtube-nocookie.com/embed/${first}?${params}${queue}`;
}

export function watchUrl(item: PlayableLink): string {
  if (item.kind === "playlist" && item.playlistId) {
    return item.youtubeId
      ? `https://www.youtube.com/watch?v=${item.youtubeId}&list=${item.playlistId}`
      : `https://www.youtube.com/playlist?list=${item.playlistId}`;
  }
  return `https://www.youtube.com/watch?v=${item.youtubeId}`;
}
