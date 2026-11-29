"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A "watch" link that opens an embedded YouTube player on hover, keyboard
 * focus or tap. The player is only loaded once it opens, so nothing is
 * requested from YouTube until then.
 */
export function VideoHover({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrap = useRef<HTMLSpanElement>(null);

  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  // A short delay so the player doesn't flash open while the pointer passes over.
  const show = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(true), 250);
  };
  const hide = () => {
    cancel();
    timer.current = setTimeout(() => setOpen(false), 200);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onDown = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  useEffect(() => cancel, []);

  return (
    // Hover only counts for a real mouse: a tap also fires enter and leave, which would close it again.
    <span
      className="video"
      ref={wrap}
      onPointerEnter={(event) => event.pointerType === "mouse" && show()}
      onPointerLeave={(event) => event.pointerType === "mouse" && hide()}
    >
      <button
        type="button"
        className="video-link"
        aria-expanded={open}
        onClick={() => {
          cancel();
          setOpen((value) => !value);
        }}
        onFocus={show}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M6 4l14 8-14 8z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
        Video: {title}
      </button>
      {open && (
        <span className="video-pop">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
            title={title}
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
          <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">
            Open on YouTube
          </a>
        </span>
      )}
    </span>
  );
}
