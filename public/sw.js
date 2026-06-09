/**
 * Checklist PWA Service Worker for Offline Notifications and Caching
 */

const CACHE_NAME = "checklist-cache-v1";
const ASSETS = [
  "/",
  "/index.html",
  "/logo_pwa.png",
  "/manifest.json"
];

// Helper to interact with the shared IndexedDB ("checklist_db")
function getDBValue(key) {
  return new Promise((resolve) => {
    const request = indexedDB.open("checklist_db", 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("state")) {
        db.createObjectStore("state");
      }
    };
    request.onsuccess = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("state")) {
        resolve(null);
        return;
      }
      try {
        const transaction = db.transaction("state", "readonly");
        const store = transaction.objectStore("state");
        const getReq = store.get(key);
        getReq.onsuccess = () => resolve(getReq.result);
        getReq.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
}

function setDBValue(key, value) {
  return new Promise((resolve) => {
    const request = indexedDB.open("checklist_db", 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("state")) {
        db.createObjectStore("state");
      }
    };
    request.onsuccess = (e) => {
      const db = e.target.result;
      try {
        const transaction = db.transaction("state", "readwrite");
        const store = transaction.objectStore("state");
        store.put(value, key);
        transaction.oncomplete = () => resolve(true);
      } catch (err) {
        resolve(false);
      }
    };
    request.onerror = () => resolve(false);
  });
}

// Check activity rules and trigger local PWA background reminders
async function checkAndTriggerBackgroundReminder() {
  const isEnabled = await getDBValue("reminderEnabled");
  if (!isEnabled) return;

  const mainTitle = (await getDBValue("mainTitle")) || "Checklist";

  const now = new Date();
  const currentHour = now.getHours();

  // reminders should start from 8:00 AM if there hasn't been any activity from 6:00 AM
  // and send them every 2 hours if no activity is done till 9 PM.
  if (currentHour < 8 || currentHour >= 21) {
    return; // out of reminder target hours (8:00 AM -> 9:00 PM)
  }

  // Get index for 6:00 AM today
  const sixAMToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0, 0).getTime();
  const lastActivity = (await getDBValue("lastActivityTime")) || 0;

  // "if there hasn't been any activity from 6:00 AM" (so if activity >= 6:00 AM today, we SKIP reminders)
  if (lastActivity >= sixAMToday) {
    return;
  }

  const lastReminder = (await getDBValue("lastReminderTime")) || 0;
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

  // Trigger every 2 hours (with a 2-minute margin for scheduling variations)
  if (now.getTime() - lastReminder >= TWO_HOURS_MS - 120000) {
    if (self.Notification && self.Notification.permission === "granted") {
      await self.registration.showNotification(`${mainTitle} Reminder ⏰`, {
        body: "Hey there! You haven't checked off any tasks yet today. Let's secure some wins! 💪",
        icon: "/logo_pwa.png",
        badge: "/logo_pwa.png",
        tag: "checklist-activity-reminder",
        renotify: true
      });
      await setDBValue("lastReminderTime", now.getTime());
    }
  }
}

// SW Install Lifecycle
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// SW Activate Lifecycle
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Periodic Background Sync registration handler
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "checklist-reminder-sync") {
    event.waitUntil(checkAndTriggerBackgroundReminder());
  }
});

// Watch for manual messages to query reminders (fallback/direct triggers)
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "CHECK_REMINDERS") {
    event.waitUntil(checkAndTriggerBackgroundReminder());
  }
});

// Fallback fetch helper to ensure offline functional page loading
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(() => {
        return caches.match("/index.html");
      })
    );
  } else {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        return cachedResponse || fetch(event.request);
      })
    );
  }
});
