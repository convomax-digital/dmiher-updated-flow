import React, { useState, useEffect, useRef } from "react";
import { ImageOff } from "./icons";
import resolveImage from "../utils/resolveImage";

/**
 * SafeImage — drop-in replacement for <img> that renders a
 * "No image available" placeholder when the src is missing or fails to load.
 *
 * Also normalises the src through resolveImage() so callers can pass
 * any shape the backend returns (absolute URL, "assets/..." path,
 * legacy "storage/..." path, or a stale localhost reference) without
 * having to wrap every call site themselves. Absolute URLs and data:
 * URIs are passed through unchanged.
 *
 * Use it everywhere EXCEPT hero banners and grid backgrounds.
 *
 * Props:
 *   src          — image URL (falsy → placeholder)
 *   alt          — alt text (defaults to "")
 *   className    — applied to both <img> and the placeholder wrapper
 *   wrapperStyle — optional inline style for placeholder wrapper
 *   ...rest      — forwarded to <img>
 */
function SafeImage({
  src,
  alt = "",
  className = "",
  wrapperStyle,
  onClick,
  style,
  // Opt an ABOVE-THE-FOLD image out of deferred loading. Content images default
  // to lazy (see below), which is right for the long tail but wrong for the one
  // or two images a visitor sees immediately — those are usually the LCP element,
  // and deferring them delays it. Use sparingly: marking everything "priority"
  // is the same as marking nothing.
  priority = false,
  ...rest
}) {
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef(null);

  // Resolve once per src change. resolveImage() returns "" for falsy or
  // non-string inputs so the placeholder branch below handles them.
  const resolvedSrc =
    typeof src === "string" && src.trim() ? resolveImage(src) : "";

  useEffect(() => {
    setErrored(false);
    setLoaded(false);
  }, [resolvedSrc]);

  // Handle cached images that may already be complete before onLoad attaches.
  useEffect(() => {
    const node = imgRef.current;
    if (node && node.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [resolvedSrc]);

  const isMissing = !resolvedSrc || errored;

  if (isMissing) {
    return (
      <div
        className={`safe-image-fallback ${className}`}
        style={{ ...wrapperStyle, ...style }}
        role="img"
        aria-label={alt || "No image available"}
        onClick={onClick}
      >
        <ImageOff className="safe-image-fallback-icon" />
        <span className="safe-image-fallback-text">No image available</span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={resolvedSrc}
      alt={alt}
      className={`${className} ${loaded ? "" : "safe-image-loading"}`.trim()}
      style={style}
      onClick={onClick}
      onLoad={() => setLoaded(true)}
      onError={() => setErrored(true)}
      // SafeImage is for content images, never hero banners (see doc above), so
      // deferring offscreen ones is safe and trims the initial load. `priority`
      // flips the one or two above-the-fold images back to eager + high so they
      // are not queued behind the rest. decoding stays async either way, which
      // keeps image decode off the main thread and never blocks text paint.
      // All three remain overridable via ...rest.
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      {...rest}
    />
  );
}

export default SafeImage;
