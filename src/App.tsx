/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, Settings, X, Save, RefreshCw, Sparkles } from "lucide-react";

// ============================================================================
// Types & Defaults
// ============================================================================

interface ChecklistItem {
  id: string;
  title: string;
  isCompleted: boolean;
  orderIndex: number;
  lastUpdated: number;
}

interface ThemeColor {
  name: string;
  primary: string;       // Hex value
  primaryLight: string;  // Light tint (10% opacity)
  primaryBorder: string; // Border tint (40% opacity)
  bgGradient: string;    // Light screen bg
  accentClass: string;   // Tailwind BG color
  textClass: string;     // Tailwind Text color
}

const DAILY_THEMES: ThemeColor[] = [
  { name: "Orange", primary: "#FF9500", primaryLight: "rgba(255, 149, 0, 0.1)", primaryBorder: "rgba(255, 149, 0, 0.4)", bgGradient: "from-orange-50/50 to-amber-50/20", accentClass: "bg-[#FF9500]", textClass: "text-[#FF9500]" },
  { name: "Blue", primary: "#007AFF", primaryLight: "rgba(0, 122, 255, 0.1)", primaryBorder: "rgba(0, 122, 255, 0.4)", bgGradient: "from-blue-50/50 to-indigo-50/20", accentClass: "bg-[#007AFF]", textClass: "text-[#007AFF]" },
  { name: "Green", primary: "#34C759", primaryLight: "rgba(52, 199, 89, 0.1)", primaryBorder: "rgba(52, 199, 89, 0.4)", bgGradient: "from-green-50/50 to-emerald-50/20", accentClass: "bg-[#34C759]", textClass: "text-[#34C759]" },
  { name: "Purple", primary: "#AF52DE", primaryLight: "rgba(175, 82, 222, 0.1)", primaryBorder: "rgba(175, 82, 222, 0.4)", bgGradient: "from-purple-50/50 to-fuchsia-50/20", accentClass: "bg-[#AF52DE]", textClass: "text-[#AF52DE]" },
  { name: "Pink", primary: "#FF2D55", primaryLight: "rgba(255, 45, 85, 0.1)", primaryBorder: "rgba(255, 45, 85, 0.4)", bgGradient: "from-pink-50/50 to-rose-50/20", accentClass: "bg-[#FF2D55]", textClass: "text-[#FF2D55]" },
  { name: "Red", primary: "#FF3B30", primaryLight: "rgba(255, 59, 48, 0.1)", primaryBorder: "rgba(255, 59, 48, 0.4)", bgGradient: "from-red-50/50 to-orange-50/20", accentClass: "bg-[#FF3B30]", textClass: "text-[#FF3B30]" },
  { name: "Mint", primary: "#00C7BE", primaryLight: "rgba(0, 199, 190, 0.1)", primaryBorder: "rgba(0, 199, 190, 0.4)", bgGradient: "from-teal-50/50 to-emerald-50/20", accentClass: "bg-[#00C7BE]", textClass: "text-[#00C7BE]" },
  { name: "Cyan", primary: "#32ADE6", primaryLight: "rgba(50, 173, 230, 0.1)", primaryBorder: "rgba(50, 173, 230, 0.4)", bgGradient: "from-sky-50/50 to-cyan-50/20", accentClass: "bg-[#32ADE6]", textClass: "text-[#32ADE6]" },
  { name: "Indigo", primary: "#5856D6", primaryLight: "rgba(88, 86, 214, 0.1)", primaryBorder: "rgba(88, 86, 214, 0.4)", bgGradient: "from-indigo-50/50 to-violet-50/20", accentClass: "bg-[#5856D6]", textClass: "text-[#5856D6]" },
  { name: "Teal", primary: "#30B0C7", primaryLight: "rgba(48, 176, 199, 0.1)", primaryBorder: "rgba(48, 176, 199, 0.4)", bgGradient: "from-teal-50/50 to-sky-50/20", accentClass: "bg-[#30B0C7]", textClass: "text-[#30B0C7]" }
];

const checkPlaceholder = (title: string): boolean => {
  const trimmed = title.trim();
  if (!trimmed) return true;
  return trimmed.toLowerCase().startsWith("task ") && trimmed.length <= 7;
};

const getPrimaryMessageWord = (title: string): string => {
  if (!title) return "";
  // Strip common emojis at the start/end
  let clean = title.replace(/[\u{1F300}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 3) {
    return clean;
  }
  return words.slice(0, 3).join(" ") + "...";
};

const generateReminderBody = (items: ChecklistItem[]): string => {
  const uncheckedRealTasks = (items || []).filter(item => {
    if (item.isCompleted) return false;
    const title = item.title ? item.title.trim() : "";
    if (!title) return false;
    const isPlaceholder = title.toLowerCase().startsWith("task ") && title.length <= 7;
    return !isPlaceholder;
  });

  if (uncheckedRealTasks.length === 0) {
    const fallbacks = [
      "Let's lock in today's first win! Press & hold a block to customize your chores. 🎯",
      "Ready to start the day? Open the app and setup your goals! 🚀",
      "What's the game plan for today? Setup your checklist blocks! 🛠️"
    ];
    return fallbacks[Math.floor(Math.random() * fallbacks.length)];
  }

  const funnyTemplates = [
    (t1: string, t2: string) => t2 
      ? `Your '${t1}' and '${t2}' are not gonna do themselves, chop chop! 😉` 
      : `Your '${t1}' is not gonna do itself, chop chop! 😉`,
    (t1: string, t2: string) => t2 
      ? `Yo! '${t1}' and '${t2}' are calling. Let's get them checked off! 🚀` 
      : `Yo! '${t1}' is calling. Let's finish it and keep that streak! ⚡️`,
    (t1: string, t2: string) => t2 
      ? `Pssssst... '${t1}' and '${t2}' are lonely today. Let's tick them off! 🎯` 
      : `Pssssst... '${t1}' is waiting for you. Ready to crush it? 💪`,
    (t1: string, t2: string) => t2 
      ? `No excuses! Let's lock in '${t1}' and '${t2}' to keep your momentum going! 🔥` 
      : `No excuses! Let's lock in '${t1}' and dominate the day! 👑`,
    (t1: string, t2: string) => t2 
      ? `Your checklist is whispering: '${t1}' & '${t2}' are waiting! 🗣️` 
      : `Your checklist is whispering: '${t1}' is waiting for you! 🤫`
  ];

  const t1 = getPrimaryMessageWord(uncheckedRealTasks[0].title);
  const t2 = uncheckedRealTasks.length > 1 ? getPrimaryMessageWord(uncheckedRealTasks[1].title) : "";
  const index = Math.floor(Math.random() * funnyTemplates.length);
  return funnyTemplates[index](t1, t2);
};

const getEncouragementMessage = (): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) {
    return "Good morning! Let's finish a few tasks early! ☀️";
  } else if (hour >= 12 && hour < 17) {
    return "Good afternoon! Keep checking those items! 🚀";
  } else if (hour >= 17 && hour < 21) {
    return "Good evening! Let's try and finish everything! 🌙";
  } else {
    return "Almost time for bed! Did we get everything done? 💤";
  }
};

interface StreakMessageDetails {
  text: string;
  accentClass: string;
  icon: string;
}

const getStreakStatusMessage = (positiveStreak: number, negativeStreak: number, streakPauseActive?: boolean): StreakMessageDetails => {
  if (streakPauseActive && positiveStreak >= 2) {
    return { 
      text: `Streak saved! Complete today's checklist or your 🔥 ${positiveStreak}-day streak is gone tomorrow! ⚠️`, 
      accentClass: "text-amber-600 dark:text-amber-500 font-extrabold animate-pulse", 
      icon: "⚠️" 
    };
  }
  if (positiveStreak > 0) {
    if (positiveStreak === 1) {
      return { text: "1 day streak! Momentum starts here 🌱", accentClass: "text-orange-600 dark:text-orange-400 font-semibold", icon: "🌱" };
    }
    if (positiveStreak === 2) {
      return { text: "2 days streak! Spark is fully lit ⚡️", accentClass: "text-orange-600 dark:text-orange-400 font-bold", icon: "⚡️" };
    }
    if (positiveStreak >= 3 && positiveStreak <= 5) {
      return { text: `${positiveStreak} days streak! You're on fire! 🔥`, accentClass: "text-amber-600 dark:text-amber-500 font-extrabold", icon: "🔥" };
    }
    if (positiveStreak >= 6 && positiveStreak <= 9) {
      return { text: `${positiveStreak} days streak! Unstoppable force! 🚀`, accentClass: "text-red-500 dark:text-red-400 font-extrabold", icon: "🚀" };
    }
    if (positiveStreak >= 10 && positiveStreak <= 19) {
      return { text: `${positiveStreak} days legendary! Absolute masterclass 👑`, accentClass: "text-purple-600 dark:text-purple-400 font-extrabold tracking-wide", icon: "👑" };
    }
    if (positiveStreak >= 20 && positiveStreak <= 29) {
      return { text: `${positiveStreak} days of pure titanium discipline 💎`, accentClass: "text-cyan-600 dark:text-cyan-400 font-extrabold tracking-wide", icon: "💎" };
    }
    return { text: `${positiveStreak} days god-tier! A galaxy of consistency 🌌`, accentClass: "text-indigo-600 dark:text-indigo-400 font-black tracking-wider", icon: "🌌" };
  } else if (negativeStreak > 0) {
    if (negativeStreak === 1) {
      return { text: "1 day off. Perfect moment for a dynamic comeback! 💪", accentClass: "text-neutral-500/80 font-semibold", icon: "💪" };
    }
    if (negativeStreak === 2) {
      return { text: "2 days quiet. Let's break the cycle and win today! 💥", accentClass: "text-neutral-500/90 font-semibold", icon: "💥" };
    }
    return { text: `${negativeStreak} days paused. The best fresh start begins right now! 🌅`, accentClass: "text-neutral-600 dark:text-neutral-400 font-bold", icon: "🌅" };
  } else {
    return { text: "0 days streak. Let's lock in today's first win! 🎯", accentClass: "text-neutral-400 dark:text-neutral-500 font-medium", icon: "🎯" };
  }
};

// Custom tactile feedback trigger (Web Vibration API)
const playHaptic = (intensity: "medium" | "heavy") => {
  if (typeof navigator !== "undefined" && navigator.vibrate) {
    if (intensity === "heavy") {
      navigator.vibrate([60, 50, 60]);
    } else {
      navigator.vibrate(35);
    }
  }
};

interface CalculatedStreak {
  positiveStreak: number;
  negativeStreak: number;
  streakPauseActive: boolean;
}

const calculateStreakFromDates = (completedDatesStr: string[]): CalculatedStreak => {
  const completedSet = new Set(
    completedDatesStr
      .map((d) => (d ? d.trim() : ""))
      .filter((d) => d !== "")
  );

  const today = new Date();
  const todayStr = today.toDateString();

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toDateString();

  const isCompletedToday = completedSet.has(todayStr);
  const isCompletedYesterday = completedSet.has(yesterdayStr);

  let positiveStreak = 0;
  let streakPauseActive = false;

  // 1. Determine if a pause/grace period is active TODAY
  // A pause is active today if:
  // - today is NOT completed
  // - AND yesterday is NOT completed
  // - AND there was a streak of at least 2 consecutive days prior to yesterday
  if (!isCompletedToday && !isCompletedYesterday) {
    const dayBeforeYesterday = new Date(today);
    dayBeforeYesterday.setDate(dayBeforeYesterday.getDate() - 2);
    const dayBeforeYesterday2 = new Date(today);
    dayBeforeYesterday2.setDate(dayBeforeYesterday2.getDate() - 3);

    if (completedSet.has(dayBeforeYesterday.toDateString()) && completedSet.has(dayBeforeYesterday2.toDateString())) {
      streakPauseActive = true;
    }
  }

  // 2. Calculate positive streak traversing backwards
  let startCheckDate = new Date(today);
  if (!isCompletedToday) {
    startCheckDate = yesterday;
  }

  let pCheck = new Date(startCheckDate);
  let pStreak = 0;
  let gapAllowedUsed = false;
  let safetyCount = 0;

  while (safetyCount < 1000) {
    safetyCount++;
    const curStr = pCheck.toDateString();
    if (completedSet.has(curStr)) {
      pStreak++;
      pCheck.setDate(pCheck.getDate() - 1);
    } else {
      // Gap day found (not completed). Can we apply our 1-day pause grace period?
      if (!gapAllowedUsed) {
        const prev1 = new Date(pCheck);
        prev1.setDate(prev1.getDate() - 1);
        const prev2 = new Date(pCheck);
        prev2.setDate(prev2.getDate() - 2);

        if (completedSet.has(prev1.toDateString()) && completedSet.has(prev2.toDateString())) {
          gapAllowedUsed = true;
          pCheck.setDate(pCheck.getDate() - 1);
        } else {
          break;
        }
      } else {
        break;
      }
    }
  }
  positiveStreak = pStreak;

  // 3. Calculate negativeStreak
  let negativeStreak = 0;
  if (!isCompletedToday && !isCompletedYesterday && !streakPauseActive && completedSet.size > 0) {
    // Find the oldest completed date to avoid counting days prior to the user's first completed task
    let oldestTime = Infinity;
    completedSet.forEach((dateStr) => {
      const t = Date.parse(dateStr);
      if (!isNaN(t) && t < oldestTime) {
        oldestTime = t;
      }
    });

    let nCheck = new Date(yesterday);
    let nSafety = 0;
    while (nSafety < 366) {
      nSafety++;
      // Stop counting if we have traversed past the oldest recorded completion time
      if (nCheck.getTime() < oldestTime - 24 * 60 * 60 * 1000) {
        break;
      }
      if (!completedSet.has(nCheck.toDateString())) {
        negativeStreak++;
        nCheck.setDate(nCheck.getDate() - 1);
      } else {
        break;
      }
    }
  }

  return {
    positiveStreak,
    negativeStreak,
    streakPauseActive
  };
};

// IndexedDB Helper to persist and sync core states with the PWA Service Worker
const setDBValue = (key: string, value: any): Promise<boolean> => {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(false);
      return;
    }
    const request = indexedDB.open("checklist_db", 1);
    request.onupgradeneeded = (e: any) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("state")) {
        db.createObjectStore("state");
      }
    };
    request.onsuccess = (e: any) => {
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
};

// ============================================================================
// Core Confetti Simulation Component
// ============================================================================

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  rot: number;
  speedY: number;
  speedX: number;
  speedRot: number;
}

function ConfettiCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      }
    };
    window.addEventListener("resize", handleResize);

    const colors = ["#FF5722", "#E91E63", "#9C27B0", "#00BCD4", "#4CAF50", "#FFEB3B", "#FF9800", "#3F51B5"];
    const particles: ConfettiPiece[] = Array.from({ length: 120 }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: Math.random() * -100 - 20,
      size: Math.random() * 12 + 8,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      speedY: Math.random() * 5 + 4,
      speedX: Math.random() * 4 - 2,
      speedRot: Math.random() * 5 - 2.5
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.y += p.speedY;
        p.x += p.speedX;
        p.rot += p.speedRot;

        // Reset particle if below screen
        if (p.y > height) {
          p.y = -20;
          p.x = Math.random() * width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        // Draw a cute square or circle confetti piece
        if (p.id % 2 === 0) {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-50 w-full h-full" />;
}

// ============================================================================
// Checklist Cell Helper component with customizable Long-Press action
// ============================================================================

interface CellProps {
  key?: string;
  item: ChecklistItem;
  index: number;
  theme: ThemeColor;
  onToggle: () => void;
  onEdit: () => void;
  onSwap: (fromIndex: number, toIndex: number) => void;
  activeDragId: string | null;
  setActiveDragId: (id: string | null) => void;
  hoveredIndex: number | null;
  setHoveredIndex: (idx: number | null) => void;
}

function ChecklistCell({ 
  item, 
  index, 
  theme, 
  onToggle, 
  onEdit, 
  onSwap, 
  activeDragId, 
  setActiveDragId,
  hoveredIndex,
  setHoveredIndex
}: CellProps) {
  const isPlace = checkPlaceholder(item.title);
  const rootRef = useRef<HTMLDivElement | null>(null);

  // States to animate active hold behavior (long-press edit)
  const [isHolding, setIsHolding] = useState(false);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const hoveredIndexRef = useRef<number | null>(null);

  const isCompleted = item.isCompleted;
  const isFirstMount = useRef(true);
  const [animateTrigger, setAnimateTrigger] = useState(0);

  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setAnimateTrigger(prev => prev + 1);
  }, [isCompleted]);

  const handleStart = (e: React.PointerEvent) => {
    // If the touch down target is the button itself, let the button handle tap exclusively
    if ((e.target as HTMLElement).closest("button")) {
      return;
    }
    
    setIsHolding(true);

    // Trigger edit after 600ms of uninterrupted press
    holdTimerRef.current = setTimeout(() => {
      playHaptic("heavy");
      onEdit();
      setIsHolding(false);
    }, 600);
  };

  const handleEnd = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
  };

  const handleCancel = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
  };

  const handleDragStart = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }
    setIsHolding(false);
    setIsDragging(true);
    setActiveDragId(item.id);
    playHaptic("medium");
  };

  const handleDrag = (_e: any, info: any) => {
    const x = info.point.x;
    const y = info.point.y;

    let element: Element | null = null;
    const currentEl = rootRef.current;
    if (currentEl) {
      const originalPE = currentEl.style.pointerEvents;
      currentEl.style.pointerEvents = "none";
      element = document.elementFromPoint(x, y);
      currentEl.style.pointerEvents = originalPE;
    } else {
      element = document.elementFromPoint(x, y);
    }

    if (element) {
      const cell = element.closest("[data-index]");
      if (cell) {
        const targetIndexAttr = cell.getAttribute("data-index");
        if (targetIndexAttr !== null) {
          const targetIndex = parseInt(targetIndexAttr, 10);
          if (targetIndex !== index) {
            hoveredIndexRef.current = targetIndex;
            setHoveredIndex(targetIndex);
            return;
          }
        }
      }
    }
    hoveredIndexRef.current = null;
    setHoveredIndex(null);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    setActiveDragId(null);
    
    const finalTarget = hoveredIndexRef.current;
    if (finalTarget !== null && finalTarget !== index) {
      onSwap(index, finalTarget);
    }
    
    hoveredIndexRef.current = null;
    setHoveredIndex(null);
    playHaptic("medium");
  };

  const isHoveredTarget = hoveredIndex === index && activeDragId !== item.id;

  // Compile visual animation properties
  const animationTarget: any = {
    scale: isDragging 
      ? 1.06 
      : isHoveredTarget 
        ? 0.91 
        : isHolding 
          ? 0.95 
          : 1.0,
    zIndex: isDragging ? 50 : isHoveredTarget ? 20 : 10,
    boxShadow: isDragging 
      ? "0 30px 60px -15px rgba(0, 0, 0, 0.3)" 
      : isHoveredTarget
        ? "inset 0 4px 12px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.01)"
        : isHolding 
          ? "0 4px 12px rgba(0, 0, 0, 0.02)" 
          : "0 8px 30px rgba(0, 0, 0, 0.04)",
  };

  if (!isDragging && !isHolding) {
    if (animateTrigger > 0) {
      if (isCompleted) {
        animationTarget.scale = [1, 1.05, 0.97, 1.015, 1];
        animationTarget.rotate = [0, -1.2, 1.2, -0.6, 0.6, 0];
      } else {
        animationTarget.scale = [1, 0.94, 1.01, 1];
      }
    }
  }

  const transitionTarget: any = isDragging
    ? { type: "spring", stiffness: 1200, damping: 55, mass: 0.08 }
    : { 
        type: "spring", 
        stiffness: 350, 
        damping: 25,
        scale: (!isDragging && !isHolding && animateTrigger > 0)
          ? { type: "tween", duration: 0.38, ease: "easeInOut" }
          : { type: "spring", stiffness: 350, damping: 25 },
        rotate: (!isDragging && !isHolding && animateTrigger > 0)
          ? { type: "tween", duration: 0.38, ease: "easeInOut" }
          : { type: "spring", stiffness: 350, damping: 25 }
      };

  return (
    <motion.div
      ref={rootRef}
      layout="position"
      data-index={index}
      animate={animationTarget}
      transition={transitionTarget}
      drag
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.9}
      dragMomentum={false}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      className={`relative flex flex-col landscape:flex-row items-center justify-between landscape:justify-start py-4 sm:py-5 px-3 landscape:py-4 landscape:px-4 rounded-[22px] select-none transition-[background-color,border-color,filter] duration-300 h-full w-full touch-none
        ${isPlace 
          ? "bg-[#9E9E9E]/[0.02] opacity-70 border-[3px] border-dashed border-gray-200" 
          : isHoveredTarget
            ? "bg-neutral-100/60 border-[3px] border-dashed"
            : "bg-white"
        }
        ${!isPlace && item.isCompleted ? "border-[3px]" : isHoveredTarget ? "" : "border-[3px] border-transparent"}
        ${activeDragId && activeDragId !== item.id && !isHoveredTarget ? "brightness-95 opacity-55 saturate-50 blur-[0.4px]" : "brightness-100 opacity-100"}
      `}
      style={{
        borderColor: isHoveredTarget 
          ? theme.primary 
          : (!isPlace && item.isCompleted ? theme.primaryBorder : undefined),
      }}
      onPointerDown={handleStart}
      onPointerUp={handleEnd}
      onPointerCancel={handleCancel}
      onPointerLeave={handleCancel}
    >
      {/* Checkbox circle indicator */}
      <div className="flex-1 landscape:flex-initial flex items-center justify-center shrink-0">
        <button
          type="button"
          disabled={isPlace}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={`flex items-center justify-center rounded-full w-5.5 h-5.5 sm:w-6.5 sm:h-6.5 landscape:w-5 landscape:h-5 sm:landscape:w-6.5 sm:landscape:h-6.5 transition-all duration-200 shadow-sm
            ${item.isCompleted 
              ? `${theme.accentClass} text-white scale-110 shadow-md` 
              : isPlace 
                ? "bg-gray-100/55 cursor-not-allowed" 
                : "bg-gray-50 text-transparent hover:scale-105"
            }
          `}
          style={{
            backgroundColor: !item.isCompleted && !isPlace ? theme.primaryLight : undefined,
            color: !item.isCompleted ? theme.primary : undefined
          }}
        >
          {item.isCompleted ? (
            <Check size={11} className="stroke-[3.5] landscape:scale-95 sm:landscape:scale-100" />
          ) : !isPlace ? (
            <Check size={8.5} className="stroke-[3] opacity-25 landscape:scale-95 sm:landscape:scale-100" />
          ) : null}
        </button>
      </div>

      {/* Task text title */}
      <div className="flex-[1.5] landscape:flex-1 flex items-center justify-center landscape:justify-start w-full px-1 landscape:px-0 landscape:pl-3 min-w-0">
        <p
          className={`text-[17px] sm:text-[18px] md:text-[19px] landscape:text-[16px] sm:landscape:text-[18px] leading-tight select-none text-center landscape:text-left font-rounded font-medium break-words w-full
            ${isPlace 
              ? "text-neutral-900/25 font-medium" 
              : item.isCompleted
                ? "text-neutral-800/80 font-semibold"
                : "text-neutral-800 font-semibold"
            }
          `}
        >
          {item.title}
        </p>
      </div>

      {/* Invisible placeholder for safe spacing */}
    </motion.div>
  );
}

// ============================================================================
// Main Application Component
// ============================================================================

export default function App() {
  // Config state
  const [mainTitle, setMainTitle] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("mainTitle") || "Checklist";
    }
    return "Checklist";
  });
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [themeColorIndex, setThemeColorIndex] = useState<number>(0);
  const [showCelebration, setShowCelebration] = useState(false);

  // Sync document.title with the dynamic title
  useEffect(() => {
    document.title = mainTitle;
  }, [mainTitle]);

  // Dragging and Reminders state
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Modal view states
  const [isEditingMainTitle, setIsEditingMainTitle] = useState(false);
  const [editingItem, setEditingItem] = useState<ChecklistItem | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const [mainTitleDraft, setMainTitleDraft] = useState<string>("");

  // Safety backups
  const [backupData, setBackupData] = useState<string[]>([]);

  // Streak states
  const [positiveStreak, setPositiveStreak] = useState<number>(0);
  const [negativeStreak, setNegativeStreak] = useState<number>(0);
  const [todayCompleted, setTodayCompleted] = useState<boolean>(false);
  
  // 1-day pause / grace period states
  const [streakPauseActive, setStreakPauseActive] = useState<boolean>(false);

  const activeTheme = DAILY_THEMES[themeColorIndex] || DAILY_THEMES[0];

  // Register PWA Service Worker for local offline reminder delivery and handle hot-reload updates
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      let refreshing = false;

      // Automatically reload the page when a new service worker takes over control (update completed)
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });

      navigator.serviceWorker.register("/sw.js")
        .then((reg) => {
          console.log("PWA Service Worker registered successfully:", reg);
          
          // Force an immediate check for updates on load
          reg.update().catch(() => {});

          // Request Periodic Sync if supported by browser
          if ("periodicSync" in reg) {
            (reg as any).periodicSync.register("checklist-reminder-sync", {
              minInterval: 2 * 60 * 60 * 1000 // Query every 2 hours
            }).then(() => {
              console.log("Periodic Sync registered successfully");
            }).catch((err: any) => {
              console.log("Periodic Sync registration skipped/failed:", err);
            });
          }

          // Check for service worker updates periodically (every 5 minutes)
          const intervalId = setInterval(() => {
            console.log("Performing periodic PWA update check...");
            reg.update().catch(() => {});
          }, 5 * 60 * 1000);

          // Also check for update whenever the app gains focus / is opened
          const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
              console.log("App focused. Checking for PWA updates...");
              reg.update().catch(() => {});
            }
          };
          document.addEventListener("visibilitychange", handleVisibilityChange);

          return () => {
            clearInterval(intervalId);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
          };
        })
        .catch((err) => {
          console.error("Service Worker registration failed:", err);
        });
    }
  }, []);

  // Load defaults & safety initializations
  useEffect(() => {
    // 1. App Title
    const savedTitle = localStorage.getItem("mainTitle");
    if (savedTitle) {
      setMainTitle(savedTitle);
    }

    // 2. Backup Data
    const savedBackup = localStorage.getItem("savedTaskTitles");
    if (savedBackup) {
      try {
        setBackupData(JSON.parse(savedBackup));
      } catch (e) {
        console.error(e);
      }
    }

    // 3. Checklist Items
    const savedItemsStr = localStorage.getItem("mishtiChecklistItems");
    let initialItems: ChecklistItem[] = [];

    if (savedItemsStr) {
      try {
        initialItems = JSON.parse(savedItemsStr);
      } catch (e) {
        console.error(e);
      }
    }

    // Ensure list length is between 12 and 15 cells. Pad if under 12, shrink if over 15.
    if (initialItems.length > 15) {
      initialItems = initialItems.slice(0, 15);
      localStorage.setItem("mishtiChecklistItems", JSON.stringify(initialItems));
    } else if (initialItems.length < 12) {
      const merged: ChecklistItem[] = [...initialItems];
      for (let i = merged.length; i < 12; i++) {
        merged.push({
          id: `task-id-${i}-${Math.random().toString(36).substr(2, 9)}`,
          title: `Task ${i + 1}`,
          isCompleted: false,
          orderIndex: i,
          lastUpdated: Date.now()
        });
      }
      initialItems = merged;
      localStorage.setItem("mishtiChecklistItems", JSON.stringify(initialItems));
    }

    // 4. Load or backfill completed date log strings
    const savedCompletedDatesStr = localStorage.getItem("completed_dates");
    let completedDates: string[] = [];
    if (savedCompletedDatesStr) {
      try {
        completedDates = JSON.parse(savedCompletedDatesStr);
      } catch (e) {
        console.error(e);
      }
    } else {
      // Backfill for existing users so they don't lose their currently accumulated streaks
      const rawPos = localStorage.getItem("pos_streak");
      if (rawPos) {
        const legacyPos = parseInt(rawPos, 10);
        if (legacyPos > 0) {
          const isCompletedTodayYet = localStorage.getItem("todayCompleted") === "true";
          const backfilled: string[] = [];
          const startIndex = isCompletedTodayYet ? 0 : 1;
          for (let i = startIndex; i < legacyPos + startIndex; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            backfilled.push(d.toDateString());
          }
          completedDates = backfilled;
          localStorage.setItem("completed_dates", JSON.stringify(completedDates));
        }
      }
    }

    // 5. Daily midnight reset trigger based on local date transitions
    const savedDateStr = localStorage.getItem("lastResetDate");
    const todayStr = new Date().toDateString();
    let freshItems = initialItems;

    if (savedDateStr !== todayStr) {
      // Midnight daily reset trigger!
      // Reset checklist cell checkmarks for the new day
      freshItems = initialItems.map((item) => ({
        ...item,
        isCompleted: false,
        lastUpdated: Date.now()
      }));
      localStorage.setItem("mishtiChecklistItems", JSON.stringify(freshItems));
      
      // Update saved date stamp
      localStorage.setItem("lastResetDate", todayStr);
      localStorage.setItem("todayCompleted", "false");
    }

    setItems(freshItems);

    // Dynamic Daily Theme selection (0-9) not repeating previous index upon day transition
    const savedThemeStr = localStorage.getItem("themeColorIndex");
    let activeThemeIndex = savedThemeStr !== null ? parseInt(savedThemeStr, 10) : -1;

    if (activeThemeIndex === -1) {
      activeThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
      localStorage.setItem("themeColorIndex", String(activeThemeIndex));
    }

    if (savedDateStr !== todayStr) {
      const previousIndex = activeThemeIndex;
      let newThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
      if (DAILY_THEMES.length > 1) {
        while (newThemeIndex === previousIndex) {
          newThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
        }
      }
      activeThemeIndex = newThemeIndex;
      localStorage.setItem("themeColorIndex", String(activeThemeIndex));
    }
    setThemeColorIndex(activeThemeIndex);

    // 6. Calculate static states derived directly from our date log
    const finalSet = new Set(completedDates);
    const completedToday = finalSet.has(todayStr);
    setTodayCompleted(completedToday);
    localStorage.setItem("todayCompleted", completedToday ? "true" : "false");

    const calculated = calculateStreakFromDates(completedDates);
    setPositiveStreak(calculated.positiveStreak);
    setNegativeStreak(calculated.negativeStreak);
    setStreakPauseActive(calculated.streakPauseActive);

    localStorage.setItem("pos_streak", String(calculated.positiveStreak));
    localStorage.setItem("neg_streak", String(calculated.negativeStreak));
    localStorage.setItem("streak_pause_active", calculated.streakPauseActive ? "true" : "false");

    // 7. Active notification reminder state sync
    const savedReminder = localStorage.getItem("reminderEnabled") === "true";
    setReminderEnabled(savedReminder);

    // Initial Database Sync for Service Worker offline processing
    setDBValue("reminderEnabled", savedReminder);
    setDBValue("mainTitle", savedTitle || "Checklist");
    setDBValue("items", freshItems);
    setDBValue("pos_streak", calculated.positiveStreak);
    setDBValue("neg_streak", calculated.negativeStreak);
    setDBValue("streakPauseActive", calculated.streakPauseActive);
    
    const lastRemTime = localStorage.getItem("lastReminderTime") 
      ? parseInt(localStorage.getItem("lastReminderTime")!, 10) 
      : 0;
    setDBValue("lastReminderTime", lastRemTime);

    const lastActTime = localStorage.getItem("lastActivityTime")
      ? parseInt(localStorage.getItem("lastActivityTime")!, 10)
      : Date.now();
    setDBValue("lastActivityTime", lastActTime);

  }, []);

  // Periodic Reminder Loop checking rules:
  // Starts from 8:00 AM, alerts every 2 hours if no activity since 6:00 AM, stops after 9:00 PM
  useEffect(() => {
    const checkAndTriggerReminder = () => {
      const isReminderEnabled = localStorage.getItem("reminderEnabled") === "true";
      if (!isReminderEnabled) return;

      const now = new Date();
      const currentHour = now.getHours();

      // Alerts are only active starting from 8:00 AM up to 9:00 PM
      if (currentHour < 8 || currentHour >= 21) {
        return;
      }

      // Check for activity since 6:00 AM today
      const sixAMToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 6, 0, 0, 0).getTime();
      const lastActivityStr = localStorage.getItem("lastActivityTime");
      const lastActivity = lastActivityStr ? parseInt(lastActivityStr, 10) : 0;

      if (lastActivity >= sixAMToday) {
        return; // Skip if they performed activity since 6:00 AM today
      }

      const lastReminderStr = localStorage.getItem("lastReminderTime");
      const lastReminder = lastReminderStr ? parseInt(lastReminderStr, 10) : 0;
      
      const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
      
      if (now.getTime() - lastReminder >= TWO_HOURS_MS - 60000) {
        if ("Notification" in window && Notification.permission === "granted") {
          const reminderBody = generateReminderBody(items);
          new Notification(`${mainTitle} Reminder ⏰`, {
            body: reminderBody,
            icon: "/logo_pwa.png",
          });
          const timeNow = now.getTime();
          localStorage.setItem("lastReminderTime", String(timeNow));
          setDBValue("lastReminderTime", timeNow);
        }
      }
    };

    checkAndTriggerReminder();
    const interval = setInterval(checkAndTriggerReminder, 60000); // Check precisely every minute
    return () => clearInterval(interval);
  }, [items, mainTitle]);

  // Save checklist task updates
  const saveItems = (updated: ChecklistItem[]) => {
    setItems(updated);
    localStorage.setItem("mishtiChecklistItems", JSON.stringify(updated));
    setDBValue("items", updated);

    const now = Date.now();
    localStorage.setItem("lastActivityTime", String(now));
    setDBValue("lastActivityTime", now);
  };

  const updateStreakFromDates = (dates: string[]) => {
    const calculated = calculateStreakFromDates(dates);
    setPositiveStreak(calculated.positiveStreak);
    setNegativeStreak(calculated.negativeStreak);
    setStreakPauseActive(calculated.streakPauseActive);

    localStorage.setItem("pos_streak", String(calculated.positiveStreak));
    localStorage.setItem("neg_streak", String(calculated.negativeStreak));
    localStorage.setItem("streak_pause_active", calculated.streakPauseActive ? "true" : "false");

    setDBValue("pos_streak", calculated.positiveStreak);
    setDBValue("neg_streak", calculated.negativeStreak);
    setDBValue("streakPauseActive", calculated.streakPauseActive);
  };

  const manuallyAdjustCompletedDates = (newPos: number) => {
    const todayStr = new Date().toDateString();
    
    // Check if tasks were completed today
    const savedCompletedDatesStr = localStorage.getItem("completed_dates");
    let completedDates: string[] = [];
    if (savedCompletedDatesStr) {
      try {
        completedDates = JSON.parse(savedCompletedDatesStr);
      } catch (e) {
        console.error(e);
      }
    }

    const completedSet = new Set(completedDates);
    const isCompletedTodayYet = completedSet.has(todayStr);

    const finalDates: string[] = [];
    if (isCompletedTodayYet) {
      finalDates.push(todayStr);
    }

    const backfillStart = new Date();
    backfillStart.setDate(backfillStart.getDate() - 1);

    const backfillCount = isCompletedTodayYet ? newPos - 1 : newPos;
    for (let i = 0; i < backfillCount; i++) {
      const d = new Date(backfillStart);
      d.setDate(d.getDate() - i);
      finalDates.push(d.toDateString());
    }

    const uniqueDates = Array.from(new Set(finalDates)).filter(Boolean);
    localStorage.setItem("completed_dates", JSON.stringify(uniqueDates));
    updateStreakFromDates(uniqueDates);
  };

  // Toggle checklist check state
  const handleToggle = (item: ChecklistItem) => {
    const isPlace = checkPlaceholder(item.title);
    if (isPlace) return;

    playHaptic("medium");

    const updated = items.map((cell) => {
      if (cell.id === item.id) {
        return {
          ...cell,
          isCompleted: !cell.isCompleted,
          lastUpdated: Date.now()
        };
      }
      return cell;
    });

    saveItems(updated);

    // Recalculate completions & update positive/negative streaks in real-time
    const activeTasks = updated.filter((x) => !checkPlaceholder(x.title));
    const allChecked = activeTasks.length > 0 && activeTasks.every((x) => x.isCompleted);

    const todayStr = new Date().toDateString();
    
    // Get current completed dates from localStorage
    const savedCompletedDatesStr = localStorage.getItem("completed_dates");
    let completedDates: string[] = [];
    if (savedCompletedDatesStr) {
      try {
        completedDates = JSON.parse(savedCompletedDatesStr);
      } catch (e) {
        console.error(e);
      }
    }
    
    const completedSet = new Set(completedDates);
    const wasCompletedToday = completedSet.has(todayStr);

    if (allChecked) {
      if (!wasCompletedToday) {
        playHaptic("heavy");
        setShowCelebration(true);
        setTodayCompleted(true);
        localStorage.setItem("todayCompleted", "true");

        // Add today to the completed dates list
        completedSet.add(todayStr);
        const updatedDates = Array.from(completedSet);
        localStorage.setItem("completed_dates", JSON.stringify(updatedDates));

        // Re-calculate all streaks
        updateStreakFromDates(updatedDates);

        // Auto dismiss modal celebration screen after 3 seconds
        setTimeout(() => {
          setShowCelebration(false);
        }, 3000);
      }
    } else {
      if (wasCompletedToday) {
        setTodayCompleted(false);
        localStorage.setItem("todayCompleted", "false");

        // Remove today from the completed dates list
        completedSet.delete(todayStr);
        const updatedDates = Array.from(completedSet);
        localStorage.setItem("completed_dates", JSON.stringify(updatedDates));

        // Re-calculate all streaks
        updateStreakFromDates(updatedDates);
      }
    }
  };

  // Drag and Drop card swaps reordering
  const handleSwap = useCallback((fromIndex: number, toIndex: number) => {
    setItems((prevItems) => {
      const next = [...prevItems];
      const temp = next[fromIndex];
      next[fromIndex] = next[toIndex];
      next[toIndex] = temp;
      
      const updated = next.map((item, idx) => ({
        ...item,
        orderIndex: idx,
      }));
      
      saveItems(updated);
      return updated;
    });
    
    playHaptic("medium");
  }, []);

  // Standard indicator reminder alert registration
  const handleToggleReminder = async () => {
    if (!("Notification" in window)) {
      alert("⚠️ Sorry, your web browser does not support notification reminders.");
      return;
    }

    const nextVal = !reminderEnabled;
    if (nextVal) {
      let permission = Notification.permission;
      if (permission !== "granted") {
        permission = await Notification.requestPermission();
      }

      if (permission === "granted") {
        setReminderEnabled(true);
        localStorage.setItem("reminderEnabled", "true");
        setDBValue("reminderEnabled", true);
        
        const nowVal = Date.now();
        localStorage.setItem("lastReminderTime", String(nowVal));
        setDBValue("lastReminderTime", nowVal);
        
        // Show immediate feedback notification
        new Notification(`${mainTitle} Reminders Active! ⏰`, {
          body: "Awesome! You will be reminded every 2 hours starting at 8 AM if there is no activity.",
          icon: "/logo_pwa.png",
        });
      } else {
        alert("⚠️ Please enable notification permission in your browser/PWA settings to turn reminders on.");
      }
    } else {
      setReminderEnabled(false);
      localStorage.setItem("reminderEnabled", "false");
      setDBValue("reminderEnabled", false);
    }
  };

  // Backup state
  const handleSaveBackup = () => {
    const titlesArray = items.map((x) => x.title);
    localStorage.setItem("savedTaskTitles", JSON.stringify(titlesArray));
    
    // Backup completed dates log
    const completedStr = localStorage.getItem("completed_dates") || "[]";
    localStorage.setItem("saved_completed_dates", completedStr);
    
    // Fallbacks for backwards compatibility or older backups
    localStorage.setItem("saved_pos_streak", String(positiveStreak));
    localStorage.setItem("saved_neg_streak", String(negativeStreak));
    localStorage.setItem("saved_today_completed", String(todayCompleted));
    localStorage.setItem("saved_streak_pause_active", streakPauseActive ? "true" : "false");
    
    setBackupData(titlesArray);
    alert("🎉 Current task names and streak history saved to backup successfully!");
  };

  // Restore checklist title states from previous local backup
  const handleRestoreBackup = () => {
    if (backupData.length === 0) return;

    const restored = items.map((cell, idx) => {
      if (idx < backupData.length) {
        return {
          ...cell,
          title: backupData[idx],
          isCompleted: false, // Reset completion state upon restore to start fresh
          lastUpdated: Date.now()
        };
      }
      return cell;
    });

    saveItems(restored);

    // Read saved completed dates log if it exists
    const savedCompletedDates = localStorage.getItem("saved_completed_dates");
    if (savedCompletedDates !== null) {
      localStorage.setItem("completed_dates", savedCompletedDates);
      try {
        const dates = JSON.parse(savedCompletedDates);
        const todayStr = new Date().toDateString();
        const hasToday = dates.includes(todayStr);
        setTodayCompleted(hasToday);
        localStorage.setItem("todayCompleted", hasToday ? "true" : "false");
        updateStreakFromDates(dates);
      } catch (e) {
        console.error(e);
      }
    } else {
      // Legacy backup restore logic as fallback
      const savedPos = localStorage.getItem("saved_pos_streak");
      const savedNeg = localStorage.getItem("saved_neg_streak");
      const savedTodayComp = localStorage.getItem("saved_today_completed");
      const savedPause = localStorage.getItem("saved_streak_pause_active");

      let restoredPos = 0;
      let restoredNeg = 0;
      let restoredToday = false;
      let restoredPause = false;

      if (savedPos !== null) restoredPos = parseInt(savedPos, 10);
      if (savedNeg !== null) restoredNeg = parseInt(savedNeg, 10);
      if (savedTodayComp !== null) restoredToday = savedTodayComp === "true";
      if (savedPause !== null) restoredPause = savedPause === "true";

      // Recreate simulated completed dates history for backwards compatibility
      const backfilled: string[] = [];
      const startIndex = restoredToday ? 0 : 1;
      for (let i = startIndex; i < restoredPos + startIndex; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        backfilled.push(d.toDateString());
      }
      localStorage.setItem("completed_dates", JSON.stringify(backfilled));
      setTodayCompleted(restoredToday);
      localStorage.setItem("todayCompleted", restoredToday ? "true" : "false");
      updateStreakFromDates(backfilled);
    }

    alert("✨ List and streak achievements restored successfully!");
  };
  
  // Safe Header Renaming form save
  const handleSaveAppTitle = () => {
    const formatted = mainTitleDraft.trim();
    if (formatted) {
      setMainTitle(formatted);
      localStorage.setItem("mainTitle", formatted);
    }
    setIsEditingMainTitle(false);
  };

  // Edit individual task sheet form save
  const handleSaveTaskName = () => {
    if (!editingItem) return;

    const updated = items.map((x) => {
      if (x.id === editingItem.id) {
        return {
          ...x,
          title: editTitle.trim() || `Task ${x.orderIndex + 1}`,
          isCompleted: false, // reset if name alters
          lastUpdated: Date.now()
        };
      }
      return x;
    });

    saveItems(updated);
    setEditingItem(null);
  };

  // Dynamic 1-row extension (adds 3 customizable items to support up to 15 tasks)
  const handleAddRow = () => {
    if (items.length >= 15) return;

    const currentLength = items.length;
    const newItems = [...items];
    for (let i = 0; i < 3; i++) {
      const idx = currentLength + i;
      newItems.push({
        id: `task-id-${idx}-${Math.random().toString(36).substr(2, 9)}`,
        title: `Task ${idx + 1}`,
        isCompleted: false,
        orderIndex: idx,
        lastUpdated: Date.now()
      });
    }
    saveItems(newItems);
    playHaptic("heavy");
    alert("🎉 One more row of tasks (total 15 tasks) has been unlocked and added successfully! Tap and hold any new block to customize it!");
  };

  return (
    <div className={`relative h-screen h-[100dvh] w-screen flex flex-col justify-between overflow-hidden pt-safe pb-safe shadow-inner transition-colors duration-1000 bg-gradient-to-tr ${activeTheme.bgGradient}`}>
      
      {/* Background layer color backup overlay */}
      <div className="absolute inset-0 bg-[#FAF9F5] opacity-5 pointer-events-none -z-10" />

      {/* Header Area */}
      <header className="flex flex-col items-center justify-center text-center py-3 sm:py-5 landscape:py-1.5 sm:landscape:py-4 px-4 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMainTitleDraft(mainTitle);
            setIsEditingMainTitle(true);
          }}
          className="group flex items-center justify-center gap-2 px-5 py-1.5 rounded-2xl hover:bg-black/[0.03] transition-all"
        >
          <h1 className="text-2xl sm:text-3xl md:text-3xl font-bold font-sans tracking-tight text-neutral-800 select-none landscape:text-xl sm:landscape:text-3xl">
            {mainTitle}
          </h1>
          <Settings size={16} className="text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>

        <div className="flex flex-row flex-wrap items-center justify-center mt-1 select-none font-sans px-4 gap-x-2 sm:gap-x-3 gap-y-0.5">
          <p className="text-[12.5px] sm:text-[14px] md:text-[15px] font-medium text-neutral-500/80 tracking-wide">
            {getEncouragementMessage()}
          </p>

          {/* Simple elegant bullet separator always visible */}
          <span className="text-neutral-300 dark:text-neutral-700 font-sans text-[11px] sm:text-[13px]" aria-hidden="true">•</span>

          {/* Streak Message */}
          {(() => {
            const streakDetails = getStreakStatusMessage(positiveStreak, negativeStreak, streakPauseActive);
            return (
              <p className={`text-[12.5px] sm:text-[14px] md:text-[15px] select-none tracking-wide ${streakDetails.accentClass}`}>
                {streakDetails.text}
              </p>
            );
          })()}
        </div>
      </header>

      {/* Grid of 4 to 5 rows x 3 columns */}
      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 sm:px-6 pb-2 sm:pb-3 landscape:pb-2 sm:landscape:pb-3 overflow-hidden flex flex-col gap-2">
        <div 
          className="grid grid-cols-3 gap-2 sm:gap-3 landscape:gap-3 sm:landscape:gap-3 w-full flex-1 min-h-0"
          style={{
            gridTemplateRows: `repeat(${Math.ceil(items.length / 3)}, minmax(0, 1fr))`
          }}
        >
          {items.slice(0, 15).map((item, idx) => (
            <ChecklistCell
              key={item.id}
              item={item}
              index={idx}
              theme={activeTheme}
              onToggle={() => handleToggle(item)}
              onEdit={() => {
                setEditTitle(item.title);
                setEditingItem(item);
              }}
              onSwap={handleSwap}
              activeDragId={activeDragId}
              setActiveDragId={setActiveDragId}
              hoveredIndex={hoveredIndex}
              setHoveredIndex={setHoveredIndex}
            />
          ))}
        </div>

        {/* Dynamic Add Row Extension Button */}
        {items.length < 15 && items.filter(x => !checkPlaceholder(x.title)).length >= 12 && (
          <motion.button
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            type="button"
            onClick={handleAddRow}
            className="mx-auto flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-orange-200 bg-white hover:bg-orange-50/50 text-orange-600 font-bold active:scale-95 transition-all text-[12.5px] shadow-sm select-none shrink-0 font-sans mt-0.5 cursor-pointer"
          >
            ✨ Add 1 More Row (Support 15 Tasks)
          </motion.button>
        )}
      </main>

      {/* Immersive Bottom Helper bar for setting trigger */}
      <footer className="w-full text-center py-2 sm:py-3 px-6 pb-safe shrink-0 flex items-center justify-center text-neutral-400/40 text-[11px] font-sans landscape:py-2.5 sm:landscape:py-3">
        <button
          type="button"
          onClick={() => {
            setMainTitleDraft(mainTitle);
            setIsEditingMainTitle(true);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/[0.01] hover:bg-black/[0.04] text-neutral-500 hover:text-neutral-700 active:scale-95 transition-all text-[12px] font-medium"
        >
          <Settings size={13} />
          Settings & Backup
        </button>
      </footer>

      {/* ========================================================================= */}
      {/* 1. iOS Style Settings sheet modally slides from bottom                      */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isEditingMainTitle && (
          <div className="fixed inset-0 z-50 flex items-end justify-center select-text">
            {/* Dark background modal layer overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditingMainTitle(false)}
              className="absolute inset-0 bg-black/35 backdrop-blur-sm"
            />

            {/* Bottom sliding controller drawer */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 24, stiffness: 220 }}
              className="relative w-full max-w-md bg-[#FAF9F5] rounded-t-[28px] p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 z-10 pb-safe pb-6 max-h-[92dvh] overflow-y-auto"
            >
              {/* Header section drawer title */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h3 className="text-lg font-bold text-neutral-800 flex items-center gap-1.5">
                  <Settings size={18} className={activeTheme.textClass} /> Settings
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditingMainTitle(false)}
                  className="p-1 px-1.5 rounded-full bg-neutral-100 text-neutral-500 hover:bg-neutral-200 transition text-[11px] font-medium"
                >
                  Close
                </button>
              </div>

              {/* Input for Title amendment */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase text-neutral-400 tracking-wider select-none">
                  App Header Title
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mainTitleDraft}
                    onChange={(e) => setMainTitleDraft(e.target.value)}
                    placeholder="Checklist Title"
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-100 shadow-sm text-neutral-800 font-medium text-sm focus:outline-none focus:ring-1.5 focus:ring-neutral-200"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAppTitle}
                    disabled={!mainTitleDraft.trim()}
                    className="px-4 py-2 rounded-xl bg-neutral-800 text-white font-semibold hover:bg-neutral-900 active:scale-95 transition-all text-xs flex items-center gap-1 shadow shadow-neutral-800/20"
                  >
                    <Save size={13} /> Save
                  </button>
                </div>
              </div>

              {/* Reminders Section */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase text-neutral-400 tracking-wider select-none">
                  ⏰ Alerts & Reminders
                </label>
                <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-neutral-100 shadow-sm">
                  <div className="flex flex-col gap-0.5 max-w-[70%] font-sans">
                    <span className="text-[13px] font-bold text-neutral-800">2-Hour Idle Alert</span>
                    <p className="text-[11px] text-neutral-500 leading-normal font-sans">
                      Reminds you every 2 hours if no tasks are done today yet.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleReminder}
                    className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none
                      ${reminderEnabled ? "bg-neutral-800" : "bg-neutral-200"}
                    `}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                        ${reminderEnabled ? "translate-x-4.5" : "translate-x-0"}
                      `}
                    />
                  </button>
                </div>
              </div>

              {/* Feature Information Cards (Streaks & Customization Help) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-amber-50/30 border border-amber-100/50 font-sans text-[11px] select-none">
                <div className="flex flex-col gap-0.5">
                  <span className="font-extrabold uppercase text-amber-800 text-[10.5px] tracking-wider flex items-center gap-1">
                    🔥 Streaks Action
                  </span>
                  <p className="text-neutral-600 leading-relaxed">
                    Complete all checklist tasks to progress. Unchecking a task rolls the streak back.
                  </p>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="font-extrabold uppercase text-amber-800 text-[10.5px] tracking-wider flex items-center gap-1">
                    ✏️ Customize Tasks
                  </span>
                  <p className="text-neutral-600 leading-relaxed">
                    Press & hold (long touch) a square on the main screen to edit or rename it anytime.
                  </p>
                </div>
              </div>

              {/* Safety, Backup, Reset control items */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold uppercase text-neutral-400 tracking-wider select-none">
                  Backup & Restore
                </label>
                <div className="grid grid-cols-2 gap-2 font-sans">
                  <button
                    type="button"
                    onClick={handleSaveBackup}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50 active:scale-95 transition-all text-xs font-semibold shadow-sm"
                  >
                    <Save size={13} className="text-neutral-500" /> Backup List
                  </button>

                  <button
                    type="button"
                    onClick={handleRestoreBackup}
                    disabled={backupData.length === 0}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold shadow-sm active:scale-95 transition-all
                      ${backupData.length === 0
                        ? "bg-neutral-50 text-neutral-300 border-neutral-100 cursor-not-allowed"
                        : "bg-orange-50/50 border-orange-100 text-orange-600 hover:bg-orange-100/50"
                      }
                    `}
                  >
                    <RefreshCw size={12} className={backupData.length === 0 ? "text-neutral-200" : "text-orange-500"} /> Restore
                  </button>
                </div>
              </div>

              {/* Adjust Active Streak (Admin Control) */}
              <div className="flex flex-col gap-1.5 p-3.5 rounded-xl bg-orange-50/20 border border-orange-100/50 font-sans">
                <div className="flex justify-between items-center">
                  <div className="flex flex-col gap-0.5 max-w-[60%]">
                    <span className="text-[11px] font-extrabold uppercase text-orange-850 tracking-wider select-none flex items-center gap-1">
                      🔥 Adjust Active Streak
                    </span>
                    <p className="text-[10px] text-neutral-500 font-sans leading-relaxed">
                      Manual overrides to safely correct or fine-tune positive streak counts.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = Math.max(0, positiveStreak - 1);
                        manuallyAdjustCompletedDates(nextVal);
                        playHaptic("medium");
                      }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50 active:scale-95 transition-all text-sm font-bold shadow-sm cursor-pointer"
                    >
                      －
                    </button>
                    <span className="min-w-[42px] text-center font-bold text-neutral-800 text-sm select-none">
                      {positiveStreak}d
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = positiveStreak + 1;
                        manuallyAdjustCompletedDates(nextVal);
                        playHaptic("medium");
                      }}
                      className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-50 active:scale-95 transition-all text-sm font-bold shadow-sm cursor-pointer"
                    >
                      ＋
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 2. iOS Style Edit Task slide-up sheet                                      */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-end justify-center select-text">
            {/* Gray backing sheet */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingItem(null)}
              className="absolute inset-0 bg-black/35 backdrop-blur-sm"
            />

            {/* Sliding form drawer */}
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-[#FAF9F5] rounded-t-[32px] p-6 shadow-2xl flex flex-col gap-5 z-10 pb-safe pb-8 max-h-[88dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xl font-bold text-neutral-800 flex items-center gap-2 font-sans">
                  ✏️ Edit Task {editingItem.orderIndex + 1}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="p-1.5 rounded-full bg-neutral-100 text-neutral-500 hover:bg-neutral-200 transition"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-semibold uppercase text-neutral-400 tracking-wider">
                  Task Title Description
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="E.g. Brush teeth"
                  className="w-full px-4 py-3 rounded-2xl bg-white border border-neutral-100 shadow-sm text-neutral-800 font-semibold text-lg focus:outline-none focus:ring-2 focus:ring-neutral-200"
                  autoFocus
                />
              </div>

              <p className="text-[12px] text-neutral-400 leading-normal italic font-sans">
                💡 Note: Main page tasks can only be launched into edit-mode with a gentle "press-and-hold" long gesture, preventing young children from editing items by accident!
              </p>

              <div className="flex gap-3 pt-2 font-sans">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="flex-1 py-3.5 rounded-2xl bg-white border border-neutral-100 text-neutral-600 hover:bg-neutral-50 active:scale-95 transition-all font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTaskName}
                  className={`flex-1 py-3.5 rounded-2xl text-white font-semibold shadow hover:brightness-105 active:scale-95 transition-all ${activeTheme.accentClass}`}
                >
                  Save Task
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* 3. Immersive 🎉 "All Done!" Celebration Screen Modal overlay                */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {showCelebration && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            
            {/* Live Confetti Particles stream cascading overlay */}
            <ConfettiCanvas />

            {/* Dark opaque overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCelebration(false)}
              className="absolute inset-0 bg-black/25 backdrop-blur-[2px]"
            />

            {/* Scale Pop Up window */}
            <motion.div
              initial={{ scale: 0.82, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", damping: 18, stiffness: 220 }}
              className="relative w-full max-w-sm bg-white rounded-[35px] p-6 sm:p-8 text-center shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] z-10 flex flex-col items-center justify-center gap-3 sm:gap-4 max-h-[88dvh] overflow-y-auto"
            >
              {/* Pulsing Sparkle Crown icon */}
              <motion.div
                animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 0.95, 1] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="text-6xl sm:text-8xl landscape:text-5xl sm:landscape:text-8xl select-none filter drop-shadow-md"
              >
                🎉
              </motion.div>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-2xl sm:text-3xl font-bold font-sans tracking-tight text-neutral-800">
                  All Done!
                </h2>
                <p className="text-[15px] font-medium text-neutral-500 leading-relaxed font-sans">
                  You've completed everything for today!
                </p>

                {/* Standard and dynamic multiples of 10 streak encouragement lines */}
                {positiveStreak > 0 && (
                  <div className="mt-2 flex flex-col gap-1 text-center">
                    <span className="text-sm font-semibold text-orange-600 dark:text-orange-500">
                      Streak: {positiveStreak} day{positiveStreak === 1 ? "" : "s"} 🔥
                    </span>
                    
                    {positiveStreak % 10 === 0 && (
                      <p className="mt-1.5 p-3 rounded-2xl bg-amber-50 border border-amber-100 text-amber-800 text-[13px] font-medium leading-relaxed animate-bounce">
                        {positiveStreak === 10 && "Whoa! You reached a 10-day streak! Absolutely legendary! Keep this blazing fire going! 🔥✨"}
                        {positiveStreak === 20 && "Brilliant! 20 days of pure dedication! You are unstoppable. An inspiration to everyone! 🏆⚡"}
                        {positiveStreak === 30 && "Incredible! A whole MONTH of completion! 30 days of excellence. You've built a habit! 👑🌟"}
                        {positiveStreak === 40 && "Phenomenal! 40-day milestone unlocked! Your consistency is super-human! 🚀💥"}
                        {positiveStreak === 50 && "Absolute Masterclass! 50 days of perfection! You are a master of checking off dreams! 🏅🔥"}
                        {positiveStreak > 50 && `Stupendous! A spectacular ${positiveStreak} days! Your discipline is legendary! 🌟🌠`}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Decorative graphic stars representing milestone check completion */}
              <div className="flex items-center gap-1.5 pt-2 text-neutral-100 select-none">
                <Sparkles size={16} className={`${activeTheme.textClass} animate-pulse`} />
                <span className={`text-[12px] font-bold uppercase tracking-wider ${activeTheme.textClass}`}>
                  {items.filter(x => !checkPlaceholder(x.title)).length} / {items.filter(x => !checkPlaceholder(x.title)).length} Complete
                </span>
                <Sparkles size={16} className={`${activeTheme.textClass} animate-pulse [animation-delay:0.3s]`} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
