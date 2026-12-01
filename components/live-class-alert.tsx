"use client";

import { useEffect, useRef, useState } from "react";
import type { UserRole } from "@/generated/prisma/enums";
import { selectUnnotifiedSessions } from "@/lib/live-class";
import styles from "./live-class-alert.module.css";

type LiveClassAlertItem = {
  sessionId: string;
  subjectCode: string;
  subjectName: string;
  sectionName: string;
  teacherName: string;
  roomName: string;
  startTime: string;
  endTime: string;
  href: string;
};

type NotificationPermissionState = NotificationPermission | "unsupported";

function isLiveClassAlertItem(value: unknown): value is LiveClassAlertItem {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.sessionId === "string" &&
    typeof record.subjectCode === "string" &&
    typeof record.subjectName === "string" &&
    typeof record.sectionName === "string" &&
    typeof record.teacherName === "string" &&
    typeof record.roomName === "string" &&
    typeof record.startTime === "string" &&
    typeof record.endTime === "string" &&
    typeof record.href === "string" &&
    record.href.startsWith("/")
  );
}

function parseLiveClasses(value: unknown): LiveClassAlertItem[] {
  if (!value || typeof value !== "object") {
    throw new Error("The live class response was invalid.");
  }
  const classes = (value as Record<string, unknown>).classes;
  if (!Array.isArray(classes) || !classes.every(isLiveClassAlertItem)) {
    throw new Error("The live class response was invalid.");
  }
  return classes;
}

function readSessionIds(storageKey: string): Set<string> {
  try {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return new Set();
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === "string")) {
      return new Set();
    }
    return new Set(parsed);
  } catch (error) {
    console.warn("Could not read live class alert preferences.", error);
    return new Set();
  }
}

function saveSessionIds(storageKey: string, ids: ReadonlySet<string>) {
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(Array.from(ids).slice(-100)),
    );
  } catch (error) {
    console.warn("Could not save live class alert preferences.", error);
  }
}

export function LiveClassAlert({
  role,
  userId,
}: {
  role: UserRole;
  userId: string;
}) {
  const [activeClasses, setActiveClasses] = useState<LiveClassAlertItem[]>([]);
  const [dismissedSessionIds, setDismissedSessionIds] = useState<Set<string>>(
    new Set(),
  );
  const [permission, setPermission] =
    useState<NotificationPermissionState>("unsupported");
  const dismissedRef = useRef<Set<string>>(new Set());
  const notifiedRef = useRef<Set<string>>(new Set());
  const serviceWorkerRef = useRef<ServiceWorkerRegistration | null>(null);
  const pollingRef = useRef(false);
  const errorReportedRef = useRef(false);
  const storagePrefix = `smart-campus-live-class:${userId}`;
  const dismissedStorageKey = `${storagePrefix}:dismissed`;
  const notifiedStorageKey = `${storagePrefix}:notified`;

  useEffect(() => {
    if (role === "ADMIN") return;
    dismissedRef.current = readSessionIds(dismissedStorageKey);
    notifiedRef.current = readSessionIds(notifiedStorageKey);
    setDismissedSessionIds(dismissedRef.current);
    setPermission(
      "Notification" in window ? window.Notification.permission : "unsupported",
    );

    let mounted = true;
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .register("/live-class-sw.js", { scope: "/" })
        .then(() => navigator.serviceWorker.ready)
        .then((registration) => {
          if (mounted) serviceWorkerRef.current = registration;
        })
        .catch((error: unknown) => {
          console.warn("Could not register the live class notification worker.", error);
        });
    }

    function syncDismissedSessions(event: StorageEvent) {
      if (event.key !== dismissedStorageKey) return;
      const next = readSessionIds(dismissedStorageKey);
      dismissedRef.current = next;
      setDismissedSessionIds(next);
    }
    window.addEventListener("storage", syncDismissedSessions);

    return () => {
      mounted = false;
      window.removeEventListener("storage", syncDismissedSessions);
    };
  }, [dismissedStorageKey, notifiedStorageKey, role]);

  useEffect(() => {
    if (role === "ADMIN") return;
    let mounted = true;

    async function showSystemNotification(item: LiveClassAlertItem) {
      if (!("Notification" in window) || window.Notification.permission !== "granted") {
        return;
      }
      if (notifiedRef.current.has(item.sessionId)) return;
      notifiedRef.current.add(item.sessionId);

      try {
        const title = `Live Class Now: ${item.subjectCode}`;
        const options: NotificationOptions = {
          body: `${item.subjectName} is in progress in ${item.sectionName}. Room ${item.roomName}, ${item.startTime}-${item.endTime}.`,
          icon: "/images/campus-logo-mark.png",
          tag: `live-class-${item.sessionId}`,
          data: { url: item.href },
        };
        const registration = serviceWorkerRef.current;
        if (registration?.active?.state === "activated") {
          await registration.showNotification(title, options);
        } else {
          const notification = new window.Notification(title, options);
          notification.onclick = () => {
            window.focus();
            window.location.assign(item.href);
            notification.close();
          };
        }
        saveSessionIds(notifiedStorageKey, notifiedRef.current);
        if (
          document.visibilityState === "visible" &&
          typeof navigator.vibrate === "function"
        ) {
          navigator.vibrate([120, 60, 120]);
        }
      } catch (error) {
        notifiedRef.current.delete(item.sessionId);
        console.error("Could not show the live class system notification.", error);
      }
    }

    async function checkForLiveClasses() {
      if (!mounted || pollingRef.current) return;
      pollingRef.current = true;
      try {
        const response = await fetch("/api/live-classes", {
          method: "POST",
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Live class check failed with status ${response.status}.`);
        }
        const result: unknown = await response.json();
        const classes = parseLiveClasses(result);
        if (!mounted) return;

        setActiveClasses(classes);
        setPermission(
          "Notification" in window
            ? window.Notification.permission
            : "unsupported",
        );
        errorReportedRef.current = false;

        if ("Notification" in window && window.Notification.permission === "granted") {
          const unseen = selectUnnotifiedSessions(classes, notifiedRef.current);
          for (const liveClass of unseen) {
            await showSystemNotification(liveClass);
          }
        }
      } catch (error) {
        if (!errorReportedRef.current) {
          console.error("Could not refresh live class alerts.", error);
          errorReportedRef.current = true;
        }
      } finally {
        pollingRef.current = false;
      }
    }

    void checkForLiveClasses();
    const interval = window.setInterval(() => {
      void checkForLiveClasses();
    }, 15_000);
    const checkOnFocus = () => {
      if (document.visibilityState === "visible") void checkForLiveClasses();
    };
    document.addEventListener("visibilitychange", checkOnFocus);
    return () => {
      mounted = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", checkOnFocus);
    };
  }, [dismissedStorageKey, notifiedStorageKey, role]);

  async function enableSystemNotifications() {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") return;

      const current = activeClasses.find(
        (item) => !dismissedSessionIds.has(item.sessionId),
      );
      if (current) {
        if (notifiedRef.current.has(current.sessionId)) return;
        const title = `Live Class Now: ${current.subjectCode}`;
        const options: NotificationOptions = {
          body: `${current.subjectName} is in progress in ${current.sectionName}. Room ${current.roomName}, ${current.startTime}-${current.endTime}.`,
          icon: "/images/campus-logo-mark.png",
          tag: `live-class-${current.sessionId}`,
          data: { url: current.href },
        };
        const registration = serviceWorkerRef.current;
        if (registration?.active?.state === "activated") {
          await registration.showNotification(title, options);
        } else {
          const notification = new window.Notification(title, options);
          notification.onclick = () => {
            window.focus();
            window.location.assign(current.href);
            notification.close();
          };
        }
        notifiedRef.current.add(current.sessionId);
        saveSessionIds(notifiedStorageKey, notifiedRef.current);
      }
    } catch (error) {
      console.error("Could not enable live class system notifications.", error);
    }
  }

  function dismiss(item: LiveClassAlertItem) {
    const next = new Set(dismissedRef.current);
    next.add(item.sessionId);
    dismissedRef.current = next;
    setDismissedSessionIds(next);
    saveSessionIds(dismissedStorageKey, next);
  }

  if (role === "ADMIN") return null;
  const currentClass = activeClasses.find(
    (item) => !dismissedSessionIds.has(item.sessionId),
  );
  if (!currentClass) return null;

  return (
    <section
      aria-label="Live class alert"
      className={styles.alert}
      role="alert"
    >
      <span aria-hidden="true" className={styles.liveIndicator} />
      <div className={styles.content}>
        <p className={styles.eyebrow}>Live class now</p>
        <strong>
          {currentClass.subjectCode} · {currentClass.subjectName}
        </strong>
        <p className={styles.details}>
          {currentClass.sectionName} · Room {currentClass.roomName}
          <span>{currentClass.startTime}-{currentClass.endTime}</span>
        </p>
        {currentClass.teacherName && (
          <p className={styles.teacher}>Teacher: {currentClass.teacherName}</p>
        )}
      </div>
      {permission === "default" && (
        <button
          className={styles.enableButton}
          onClick={() => void enableSystemNotifications()}
          type="button"
        >
          Enable alerts
        </button>
      )}
      <button
        aria-label="Dismiss live class alert"
        className={styles.dismissButton}
        onClick={() => dismiss(currentClass)}
        type="button"
      >
        ×
      </button>
    </section>
  );
}
