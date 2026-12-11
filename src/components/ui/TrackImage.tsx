"use client";

import {
  useMemo,
  useState,
  type ImgHTMLAttributes,
  type ReactNode,
  type SyntheticEvent,
} from "react";

const DEFAULT_FALLBACK = "/queue/pfp.jpg";

const YT_QUALITY_ORDER = [
  "maxresdefault",
  "sddefault",
  "hqdefault",
  "mqdefault",
  "default",
] as const;

type YouTubeQuality = (typeof YT_QUALITY_ORDER)[number];

export function buildTrackImageCandidates(
  src?: string | null,
  fallbackSrc: string = DEFAULT_FALLBACK,
): string[] {
  const candidates: string[] = [];
  const push = (value?: string | null) => {
    const url = value?.trim();
    if (url && !candidates.includes(url)) candidates.push(url);
  };

  push(src);

  if (src) {
    const ytMatch = src.match(
      /^(https?:\/\/i\.ytimg\.com\/vi\/[^/]+\/)([a-z0-9]+)\.jpg(\?.*)?$/i,
    );
    if (ytMatch) {
      const [, base, quality, query = ""] = ytMatch;
      const start = YT_QUALITY_ORDER.indexOf(
        quality.toLowerCase() as YouTubeQuality,
      );
      const nextQualities =
        start >= 0
          ? YT_QUALITY_ORDER.slice(start + 1)
          : ["hqdefault", "mqdefault", "default"];
      for (const next of nextQualities) {
        push(`${base}${next}.jpg${query}`);
      }
    }

    if (src.includes("saavncdn.com")) {
      push(src.replaceAll("500x500", "150x150"));
      push(src.replaceAll("500x500", "50x50"));
    }
  }

  push(fallbackSrc);
  return candidates;
}

type Props = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "onError" | "onLoad"
> & {
  src?: string | null;
  fallbackSrc?: string;
  renderFallback?: ReactNode;
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void;
};

export function TrackImage({
  src,
  fallbackSrc = DEFAULT_FALLBACK,
  renderFallback,
  className,
  alt = "",
  loading = "lazy",
  referrerPolicy = "no-referrer",
  draggable = false,
  onLoad,
  onError,
  ...rest
}: Props) {
  const candidates = useMemo(
    () => buildTrackImageCandidates(src, fallbackSrc),
    [src, fallbackSrc],
  );
  const primary = candidates[0] ?? "";

  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [lastPrimary, setLastPrimary] = useState(primary);

  if (primary !== lastPrimary) {
    setLastPrimary(primary);
    setAttempt(0);
    setFailed(false);
  }

  const currentSrc = candidates[Math.min(attempt, candidates.length - 1)];

  if (!currentSrc || failed) {
    if (renderFallback !== undefined) return <>{renderFallback}</>;
    return <div className={className} style={rest.style} aria-hidden />;
  }

  return (
    <img
      {...rest}
      src={currentSrc}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      referrerPolicy={referrerPolicy}
      draggable={draggable}
      onLoad={(event) => {
        const img = event.currentTarget;
        if (
          currentSrc.includes("i.ytimg.com") &&
          img.naturalWidth <= 120 &&
          attempt < candidates.length - 1
        ) {
          setAttempt((value) => value + 1);
          return;
        }
        onLoad?.(event);
      }}
      onError={(event) => {
        if (attempt < candidates.length - 1) {
          setAttempt((value) => value + 1);
        } else {
          setFailed(true);
        }
        onError?.(event);
      }}
    />
  );
}
