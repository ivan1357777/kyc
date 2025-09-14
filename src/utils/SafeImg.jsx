import React, { forwardRef, useCallback } from "react";

export const FALLBACK_DATA_URI =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'>
       <rect width='100%' height='100%' fill='#222'/>
       <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle'
         fill='#bbb' font-family='Arial' font-size='14'>image unavailable</text>
     </svg>`
  );

/**
 * SafeImg — hardened <img> with:
 * - inline SVG fallback (no external network call)
 * - lazy loading & async decoding
 * - no-referrer by default
 *
 * Usage:
 *   <SafeImg src={url} alt="..." className="w-full" />
 */
const SafeImg = forwardRef(function SafeImg(
  {
    src,
    alt = "",
    fallbackSrc = FALLBACK_DATA_URI,
    loading = "lazy",
    decoding = "async",
    referrerPolicy = "no-referrer",
    onError,
    ...rest
  },
  ref
) {
  const handleError = useCallback(
    (e) => {
      const img = e.currentTarget;
      // avoid infinite loop if fallback fails
      if (img.dataset.fallbackApplied === "1") {
        if (onError) onError(e);
        return;
      }
      img.dataset.fallbackApplied = "1";
      img.src = fallbackSrc;
      if (onError) onError(e);
    },
    [fallbackSrc, onError]
  );

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      referrerPolicy={referrerPolicy}
      onError={handleError}
      // pass-through props: className, style, width, height, srcSet, sizes, etc.
      {...rest}
    />
  );
});

export default SafeImg;
