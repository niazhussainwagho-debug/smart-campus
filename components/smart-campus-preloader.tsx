"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { CampusLogoMark } from "@/components/campus-logo-mark";
import { getPreloaderContextLabel } from "@/lib/preloader-context";
import styles from "./smart-campus-preloader.module.css";

const INITIAL_LOAD_DURATION_MS = 3_000;
const ROUTE_TRANSITION_DURATION_MS = 2_000;

function getInternalPath(anchor: HTMLAnchorElement): string | null {
  if (
    anchor.hasAttribute("download") ||
    (anchor.target && anchor.target.toLowerCase() !== "_self")
  ) {
    return null;
  }

  const destination = new URL(anchor.href, window.location.href);
  if (destination.origin !== window.location.origin) return null;
  if (destination.pathname === window.location.pathname) return null;
  return destination.pathname;
}

export function SmartCampusPreloader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [contextLabel, setContextLabel] = useState("Loading Smart Campus...");
  const [durationMs, setDurationMs] = useState(INITIAL_LOAD_DURATION_MS);
  const [transitionKey, setTransitionKey] = useState(0);
  const currentPathRef = useRef<string | null>(null);
  const pendingPathRef = useRef<string | null>(null);
  const visibleRef = useRef(true);
  const dismissTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
  }, []);

  const hide = useCallback(() => {
    clearTimers();
    pendingPathRef.current = null;
    visibleRef.current = false;
    setVisible(false);
  }, [clearTimers]);

  const reveal = useCallback(
    (targetPath: string, duration: number) => {
      document.documentElement.dataset.preloaderTheme =
        document.documentElement.classList.contains("dark") ? "dark" : "light";
      pendingPathRef.current = targetPath;
      visibleRef.current = true;
      setContextLabel(getPreloaderContextLabel(targetPath));
      setDurationMs(duration);
      setTransitionKey((current) => current + 1);
      setVisible(true);
      clearTimers();
      dismissTimerRef.current = window.setTimeout(hide, duration);
      safetyTimerRef.current = window.setTimeout(hide, duration);
    },
    [clearTimers, hide],
  );

  const beginNavigation = useCallback(
    (targetPath: string) => {
      if (
        targetPath === currentPathRef.current ||
        targetPath === pendingPathRef.current
      ) {
        return;
      }
      reveal(targetPath, ROUTE_TRANSITION_DURATION_MS);
    },
    [reveal],
  );

  useEffect(() => {
    if (!pathname) return;

    if (currentPathRef.current === null) {
      currentPathRef.current = pathname;
      reveal(pathname, INITIAL_LOAD_DURATION_MS);
      return () => clearTimers();
    }

    if (pathname !== currentPathRef.current) {
      currentPathRef.current = pathname;
      reveal(pathname, ROUTE_TRANSITION_DURATION_MS);
    } else if (visibleRef.current && dismissTimerRef.current === null) {
      reveal(pathname, INITIAL_LOAD_DURATION_MS);
    }

    return () => clearTimers();
  }, [clearTimers, pathname, reveal]);

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const targetPath = getInternalPath(anchor);
      if (targetPath) beginNavigation(targetPath);
    }

    function handlePopState() {
      const targetPath = window.location.pathname;
      if (targetPath !== currentPathRef.current) beginNavigation(targetPath);
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [beginNavigation]);

  return (
    <div
      aria-atomic="true"
      aria-live="polite"
      className={styles.overlay}
      data-duration={durationMs}
      data-visible={visible}
      key={transitionKey}
    >
      <div aria-hidden="true" className={styles.brandLoader}>
        <svg
          aria-hidden="true"
          className={styles.progressRing}
          viewBox="0 0 100 100"
        >
          <circle className={styles.progressTrack} cx="50" cy="50" r="46" />
          <circle className={styles.progressArc} cx="50" cy="50" r="46" />
        </svg>
        <span className={styles.logoContainer}>
          <CampusLogoMark className={styles.logo} size={46} />
        </span>
      </div>
      <p className={styles.contextLabel} role="status">
        {contextLabel}
      </p>
    </div>
  );
}
