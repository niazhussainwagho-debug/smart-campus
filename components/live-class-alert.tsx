"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { UserRole } from "@/generated/prisma/enums";
import { selectUnnotifiedSessions } from "@/lib/live-class";
import styles from "./live-class-alert.module.css";

type LiveClassAlertItem = {
  slotId: string;
  sessionId: string;
  dateKey: string;
  notificationTag: string;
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
type PushStatus =
  | "checking"
  | "ready"
  | "enabled"
  | "unavailable"
  | "unsupported"
  | "saving"
  | "error";

function isLiveClassAlertItem(value: unknown): value is LiveClassAlertItem {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.slotId === "string" &&
    typeof record.sessionId === "string" &&
    typeof record.dateKey === "string" &&
    typeof record.notificationTag === "string" &&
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

function decodeVapidPublicKey(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "=",
  );
  const binary = window.atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function savePushSubscription(
  subscription: PushSubscription,
): Promise<{ schedulerConfigured: boolean }> {
  const response = await fetch("/api/push-subscriptions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ subscription: subscription.toJSON() }),
  });
  const result: unknown = await response.json();
  if (!response.ok) {
    const error =
      result && typeof result === "object" &&
      typeof (result as Record<string, unknown>).error === "string"
        ? (result as Record<string, string>).error
        : "Unable to enable mobile alerts.";
    throw new Error(error);
  }
  if (!result || typeof result !== "object") {
    throw new Error("The mobile alert response was invalid.");
  }
  return {
    schedulerConfigured:
      (result as Record<string, unknown>).schedulerConfigured === true,
  };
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
  const [pushStatus, setPushStatus] = useState<PushStatus>("checking");
  const [schedulerConfigured, setSchedulerConfigured] = useState(false);
  const [pushError, setPushError] = useState("");
  const [expanded, setExpanded] = useState(false);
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
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setPushStatus("unsupported");
    } else {
      void (async () => {
        const registration = await navigator.serviceWorker.register(
          "/live-class-sw.js",
          { scope: "/" },
        );
        await navigator.serviceWorker.ready;
        if (!mounted) return;
        serviceWorkerRef.current = registration;

        const configResponse = await fetch("/api/push-subscriptions", {
          cache: "no-store",
        });
        if (!configResponse.ok) {
          throw new Error("Unable to check mobile alert setup.");
        }
        const config: unknown = await configResponse.json();
        const configRecord =
          config && typeof config === "object"
            ? (config as Record<string, unknown>)
            : {};
        setSchedulerConfigured(configRecord.schedulerConfigured === true);
        if (configRecord.vapidConfigured !== true) {
          setPushStatus("unavailable");
          return;
        }

        const subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          setPushStatus("ready");
          return;
        }
        const saved = await savePushSubscription(subscription);
        if (!mounted) return;
        setSchedulerConfigured(saved.schedulerConfigured);
        setPushStatus("enabled");
      })().catch((error: unknown) => {
        if (!mounted) return;
        console.error("Could not prepare mobile class alerts.", error);
        setPushError(
          error instanceof Error ? error.message : "Unable to prepare mobile alerts.",
        );
        setPushStatus("error");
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
        const title = `${item.subjectName} • Class in Progress`;
        const options: NotificationOptions = {
          body:
            `${item.sectionName} • Room ${item.roomName} • ${item.teacherName} ` +
            `(${item.startTime} - ${item.endTime})`,
          icon: "/icon.png",
          badge: "/icons/smart-campus-192.png",
          tag: item.notificationTag,
          requireInteraction: true,
          data: { url: item.href },
        };
        const registration = serviceWorkerRef.current;
        if (registration) {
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

        const activeTags = new Set(classes.map(({ notificationTag }) => notificationTag));
        if (serviceWorkerRef.current) {
          const notifications = await serviceWorkerRef.current.getNotifications();
          notifications
            .filter(
              ({ tag }) => tag.startsWith("live-class-") && !activeTags.has(tag),
            )
            .forEach((notification) => notification.close());
        }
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

  async function enableMobileAlerts() {
    if (
      !("Notification" in window) ||
      !("PushManager" in window) ||
      !serviceWorkerRef.current
    ) {
      setPushStatus("unsupported");
      return;
    }
    setPushStatus("saving");
    setPushError("");
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        throw new Error(
          result === "denied"
            ? "Allow notifications for Smart Campus in your browser settings."
            : "Notification permission was not granted.",
        );
      }
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) {
        throw new Error("Mobile alerts are not configured on the server yet.");
      }

      const registration = serviceWorkerRef.current;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidPublicKey(publicKey) as BufferSource,
        });
      }
      const saved = await savePushSubscription(subscription);
      setSchedulerConfigured(saved.schedulerConfigured);
      setPushStatus("enabled");
    } catch (error) {
      setPushError(
        error instanceof Error ? error.message : "Unable to enable mobile alerts.",
      );
      setPushStatus("error");
    }
  }

  function dismiss(item: LiveClassAlertItem) {
    const next = new Set(dismissedRef.current);
    next.add(item.sessionId);
    dismissedRef.current = next;
    setDismissedSessionIds(next);
    saveSessionIds(dismissedStorageKey, next);
    void serviceWorkerRef.current
      ?.getNotifications({ tag: item.notificationTag })
      .then((notifications) =>
        notifications.forEach((notification) => notification.close()),
      );
  }

  if (role === "ADMIN") return null;
  const currentClass = activeClasses.find(
    (item) => !dismissedSessionIds.has(item.sessionId),
  );
  const showEnrollmentPrompt =
    !currentClass && ["ready", "enabled", "saving", "error"].includes(pushStatus);
  if (!currentClass && !showEnrollmentPrompt) return null;

  return (
    <section
      aria-label={currentClass ? "Live class alert" : "Mobile class alerts"}
      className={styles.alert}
      role={currentClass ? "alert" : undefined}
    >
      <Image
        alt=""
        className={styles.appIcon}
        height={40}
        src="/icons/smart-campus-192.png"
        width={40}
      />
      <div className={styles.content}>
        <p className={styles.eyebrow}>
          Smart Campus <span aria-hidden="true">•</span>{" "}
          {currentClass ? "Live" : "Class alerts"}
        </p>
        <strong>
          {currentClass
            ? `${currentClass.subjectCode} · ${currentClass.subjectName}`
            : "Alerts on this device"}
        </strong>
        {currentClass ? (
          <>
            <p className={styles.details}>
              {currentClass.sectionName} · Room {currentClass.roomName}
              {!expanded && (
                <span>
                  {currentClass.startTime} - {currentClass.endTime}
                </span>
              )}
            </p>
            {expanded && (
              <p className={styles.teacher}>
                Teacher: {currentClass.teacherName} ·{" "}
                {currentClass.startTime} - {currentClass.endTime}
              </p>
            )}
          </>
        ) : (
          <p className={styles.details}>
            Get class alerts when Smart Campus is in the background.
          </p>
        )}
        {pushStatus === "enabled" && (
          <p className={styles.pushStatus}>
            {schedulerConfigured
              ? "Subscribed. Verify the recurring server schedule for closed-tab delivery."
              : "Subscribed; set CRON_SECRET and a recurring schedule for closed-tab delivery."}
          </p>
        )}
        {pushStatus === "unavailable" && currentClass && (
          <p className={styles.pushStatus}>
            Mobile push setup is required for closed-tab alerts.
          </p>
        )}
        {permission === "denied" && (
          <p className={styles.error}>
            Allow notifications for Smart Campus in your browser settings.
          </p>
        )}
        {pushError && <p className={styles.error}>{pushError}</p>}
      </div>
      <div className={styles.controls}>
        {currentClass && (
          <button
            aria-expanded={expanded}
            className={styles.controlButton}
            onClick={() => setExpanded((value) => !value)}
            type="button"
          >
            {expanded ? "Less" : "Details"}
          </button>
        )}
        {(pushStatus === "ready" || pushStatus === "error") && (
          <button
            className={styles.enableButton}
            onClick={() => void enableMobileAlerts()}
            type="button"
          >
            Enable Mobile Lock-Screen Alerts
          </button>
        )}
        {pushStatus === "saving" && (
          <span className={styles.pushStatus}>Enabling alerts…</span>
        )}
        {currentClass && (
          <button
            aria-label="Dismiss live class alert"
            className={styles.dismissButton}
            onClick={() => dismiss(currentClass)}
            type="button"
          >
            ×
          </button>
        )}
      </div>
    </section>
  );
}
