/**
 * Checklist PWA Service Worker for Offline Notifications and Caching
 */

const CACHE_NAME = "checklist-cache-v3";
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

// Helper to extract a short, punchy task label
function getPrimaryMessageWord(title) {
  if (!title) return "";
  // Strip common emojis at the start/end
  let clean = title.replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 3) {
    return clean;
  }
  return words.slice(0, 3).join(" ") + "...";
}

// Generate dynamic funny body based on unchecked tasks
function generateReminderBody(items) {
  const uncheckedRealTasks = (items || []).filter(item => {
    if (item.isCompleted) return false;
    const title = item.title ? item.title.trim() : "";
    if (!title) return false;
    // Check if it's a placeholder (e.g. "Task 1")
    const isPlaceholder = title.toLowerCase().startsWith("task ") && title.length <= 7;
    return !isPlaceholder;
  });

  if (uncheckedRealTasks.length === 0) {
    // Fallback: no custom tasks defined, encourage customization!
    const fallbacks = [
      "Let's lock in today's first win! Press & hold a block to customize your chores. 🎯",
      "Ready to start the day? Open the app and setup your goals! 🚀",
      "What's the game plan for today? Setup your checklist blocks! 🛠️"
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }

  const funnyTemplates = [
    (t1, t2) => t2 
      ? `Your '${t1}' and '${t2}' are not gonna do themselves, chop chop! 😉` 
      : `Your '${t1}' is not gonna do itself, chop chop! 😉`,
    (t1, t2) => t2 
      ? `Yo! '${t1}' and '${t2}' are calling. Let's get them checked off! 🚀` 
      : `Yo! '${t1}' is calling. Let's finish it and keep that streak! ⚡️`,
    (t1, t2) => t2 
      ? `Pssssst... '${t1}' and '${t2}' are lonely today. Let's tick them off! 🎯` 
      : `Pssssst... '${t1}' is waiting for you. Ready to crush it? 💪`,
    (t1, t2) => t2 
      ? `No excuses! Let's lock in '${t1}' and '${t2}' to keep your momentum going! 🔥` 
      : `No excuses! Let's lock in '${t1}' and dominate the day! 👑`,
    (t1, t2) => t2 
      ? `Your checklist is whispering: '${t1}' & '${t2}' are waiting! 🗣️` 
      : `Your checklist is whispering: '${t1}' is waiting for you! 🤫`
  ];

  const t1 = getPrimaryMessageWord(uncheckedRealTasks[0].title);
  const t2 = uncheckedRealTasks.length > 1 ? getPrimaryMessageWord(uncheckedRealTasks[1].title) : "";
  const index = Math.floor(Math.random() * funnyTemplates.length);
  return funnyTemplates[index](t1, t2);
}

// Check activity rules and trigger local PWA background reminders
async function checkAndTriggerBackgroundReminder() {
  const isEnabled = await getDBValue("reminderEnabled");
  if (!isEnabled) return;

  const mainTitle = (await getDBValue("mainTitle")) || "Checklist";

  const now = new Date();
  const currentHour = now.getHours();

  // reminders should start from 8:00 AM if there hasn't been any activity from 6:00 AM
  // and send them every 1 hour if tasks are not complete till 9 PM.
  if (currentHour < 8 || currentHour >= 21) {
    return; // out of reminder target hours (8:00 AM -> 9:00 PM)
  }

  // Check if today is completed (by checking both DB state and active items)
  const isCompletedToday = (await getDBValue("todayCompleted")) === true;
  const items = await getDBValue("items") || [];
  const activeTasks = items.filter(x => {
    const title = x.title ? x.title.trim() : "";
    if (!title) return false;
    const isPlaceholder = title.toLowerCase().startsWith("task ") && title.length <= 7;
    return !isPlaceholder;
  });
  const allChecked = activeTasks.length > 0 && activeTasks.every(x => x.isCompleted);
  
  if (allChecked || isCompletedToday) {
    return; // Skip if checklist is complete!
  }

  const lastReminder = (await getDBValue("lastReminderTime")) || 0;
  const ONE_HOUR_MS = 1 * 60 * 60 * 1000;

  // Trigger every 1 hour (with a 2-minute margin for scheduling variations)
  if (now.getTime() - lastReminder >= ONE_HOUR_MS - 120000) {
    if (self.Notification && self.Notification.permission === "granted") {
      const reminderText = generateReminderBody(items);
      
      await self.registration.showNotification(`${mainTitle} Reminder ⏰`, {
        body: reminderText,
        icon: "/logo_pwa.png",
        badge: "/logo_pwa.png",
        tag: `reminder-${Date.now()}` // Dynamic tag to ensure notifications stack instead of replacing each other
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

// Network-First with Cache Fallback for robust offline PWA support and instant online updates
self.addEventListener("fetch", (event) => {
  // Let browser extensions / Chrome schemes bypass service worker
  if (event.request.url.startsWith('chrome-extension') || !event.request.url.startsWith('http')) {
    return;
  }

  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => {
          return caches.match("/index.html");
        })
    );
  } else {
    // Cache local same-origin assets, let external or api calls proceed directly
    if (event.request.url.startsWith(self.location.origin)) {
      // Exclude API or dev server websocket connections if any
      if (event.request.url.includes("/api/") || event.request.url.includes("socket.io") || event.request.url.includes("ws")) {
        event.respondWith(fetch(event.request));
        return;
      }

      event.respondWith(
        fetch(event.request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => {
            return caches.match(event.request).then((cachedResponse) => {
              return cachedResponse || new Response("Asset offline", { status: 503 });
            });
          })
      );
    } else {
      event.respondWith(fetch(event.request));
    }
  }
});
