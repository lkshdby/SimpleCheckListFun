/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, Settings, X, Save, RefreshCw, Sparkles, HelpCircle } from "lucide-react";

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

      {/* Invisible prompt suggesting option to long press when holding */}
      <div className="absolute top-2 right-2 flex items-center justify-center text-neutral-400 opacity-20 hover:opacity-100">
        {!isPlace && (
          <HelpCircle size={14} className="pointer-events-none" />
        )}
      </div>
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

  const activeTheme = DAILY_THEMES[themeColorIndex] || DAILY_THEMES[0];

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

    // Always ensure exactly 12 cells, padding with placeholder tasks if missing, or shrinking if exceeding
    if (initialItems.length > 12) {
      initialItems = initialItems.slice(0, 12);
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

    setItems(initialItems);

    // 4. Daily Reset mechanism and selection of theme index
    const savedDateStr = localStorage.getItem("lastResetDate");
    const todayStr = new Date().toDateString();

    const savedThemeStr = localStorage.getItem("themeColorIndex");
    let activeThemeIndex = savedThemeStr !== null ? parseInt(savedThemeStr, 10) : -1;

    if (activeThemeIndex === -1) {
      activeThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
      localStorage.setItem("themeColorIndex", String(activeThemeIndex));
    }

    if (savedDateStr !== todayStr) {
      // Midnight daily reset trigger!
      // a. Reset checkmark state
      const resetItems = initialItems.map((item) => ({
        ...item,
        isCompleted: false,
        lastUpdated: Date.now()
      }));
      setItems(resetItems);
      localStorage.setItem("mishtiChecklistItems", JSON.stringify(resetItems));

      // b. Dynamic Daily Theme index selection (0-9) not repeating the previous day's selection
      const previousIndex = activeThemeIndex;
      let newThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
      if (DAILY_THEMES.length > 1) {
        while (newThemeIndex === previousIndex) {
          newThemeIndex = Math.floor(Math.random() * DAILY_THEMES.length);
        }
      }
      activeThemeIndex = newThemeIndex;
      localStorage.setItem("themeColorIndex", String(activeThemeIndex));

      // c. Commit date stamp
      localStorage.setItem("lastResetDate", todayStr);
    }

    setThemeColorIndex(activeThemeIndex);

    // 5. Active notification reminder state sync
    const savedReminder = localStorage.getItem("reminderEnabled") === "true";
    setReminderEnabled(savedReminder);
  }, []);

  // Periodic 2-Hour reminder checking mechanism
  useEffect(() => {
    const checkAndTriggerReminder = () => {
      const isReminderEnabled = localStorage.getItem("reminderEnabled") === "true";
      if (!isReminderEnabled) return;

      // Check if any active task (non-placeholder) has been completed today
      const anyChecked = items.some(x => x.isCompleted && !checkPlaceholder(x.title));
      if (anyChecked) {
        return; // Safe skip if they checked off anything
      }

      const now = Date.now();
      const lastReminderStr = localStorage.getItem("lastReminderTime");
      const lastReminder = lastReminderStr ? parseInt(lastReminderStr, 10) : 0;
      
      const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
      
      if (lastReminder === 0) {
        // Initial setup index: anchor to start from now so it triggers 2 hours later
        localStorage.setItem("lastReminderTime", String(now));
        return;
      }

      if (now - lastReminder >= TWO_HOURS_MS) {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`${mainTitle} Reminder ⏰`, {
            body: "Hey there! You haven't checked off any tasks yet today. Let's secure some wins! 💪",
            icon: "/logo_pwa.png",
          });
          localStorage.setItem("lastReminderTime", String(now));
        }
      }
    };

    checkAndTriggerReminder();
    const interval = setInterval(checkAndTriggerReminder, 65000); // Check every ~65 seconds
    return () => clearInterval(interval);
  }, [items, mainTitle]);

  // Save checklist task updates
  const saveItems = (updated: ChecklistItem[]) => {
    setItems(updated);
    localStorage.setItem("mishtiChecklistItems", JSON.stringify(updated));
  };

  // Toggle checklist check state
  const handleToggle = (item: ChecklistItem) => {
    const isPlace = checkPlaceholder(item.title);
    if (isPlace) return;

    playHaptic("medium");

    const updated = items.map((cell) => {
      if (cell.id === item.id) {
        const nextCompleted = !cell.isCompleted;
        // On completion, check if all tasks completed to trigger celebration
        if (nextCompleted) {
          setTimeout(() => checkAllCompleted(item.id), 120);
        }
        return {
          ...cell,
          isCompleted: nextCompleted,
          lastUpdated: Date.now()
        };
      }
      return cell;
    });

    saveItems(updated);
  };

  // Triggers beautiful sound / visual celebration if everything is checked
  const checkAllCompleted = (justCompletedId: string) => {
    // Collect non-placeholder items
    const activeTasks = items.filter((x) => !checkPlaceholder(x.title));
    
    if (activeTasks.length === 0) return;

    const allChecked = activeTasks.allSatisfy
      ? activeTasks.allSatisfy((x) => x.id === justCompletedId || x.isCompleted)
      : activeTasks.every((x) => x.id === justCompletedId || x.isCompleted);

    if (allChecked) {
      playHaptic("heavy");
      setShowCelebration(true);

      // Auto dismiss modal feedback screen after 2.5 seconds
      setTimeout(() => {
        setShowCelebration(false);
      }, 3000);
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
      
      localStorage.setItem("mishtiChecklistItems", JSON.stringify(updated));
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
        localStorage.setItem("lastReminderTime", String(Date.now()));
        
        // Show immediate feedback notification
        new Notification(`${mainTitle} Reminders Active! ⏰`, {
          body: "Awesome! You will be reminded every 2 hours if you have no active task progress.",
          icon: "/logo_pwa.png",
        });
      } else {
        alert("⚠️ Please enable notification permission in your browser/PWA settings to turn reminders on.");
      }
    } else {
      setReminderEnabled(false);
      localStorage.setItem("reminderEnabled", "false");
    }
  };

  // Backup state
  const handleSaveBackup = () => {
    const titlesArray = items.map((x) => x.title);
    localStorage.setItem("savedTaskTitles", JSON.stringify(titlesArray));
    setBackupData(titlesArray);
    alert("🎉 Current task names saved to backup successfully!");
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
    alert("✨ List restored successfully from backup!");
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

  return (
    <div className={`relative h-screen h-[100dvh] w-screen flex flex-col justify-between overflow-hidden pt-safe pb-safe shadow-inner transition-colors duration-1000 bg-gradient-to-tr ${activeTheme.bgGradient}`}>
      
      {/* Background layer color backup overlay */}
      <div className="absolute inset-0 bg-[#FAF9F5] opacity-5 pointer-events-none -z-10" />

      {/* Header Area */}
      <header className="flex flex-col items-center justify-center text-center py-4 sm:py-5 landscape:py-2.5 sm:landscape:py-4 px-4 shrink-0">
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

        <p className="text-[13px] sm:text-[14px] md:text-[15px] font-medium text-neutral-500/80 tracking-wide mt-0.5 select-none font-sans px-8 landscape:text-[12px] sm:landscape:text-[14px] landscape:mt-0">
          {getEncouragementMessage()}
        </p>
      </header>

      {/* Grid of exactly 4 rows x 3 columns */}
      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-4 sm:px-6 pb-4 sm:pb-6 landscape:pb-4 sm:landscape:pb-5 overflow-hidden">
        <div className="grid grid-cols-3 grid-rows-4 gap-2 sm:gap-3 landscape:gap-3 sm:landscape:gap-3 w-full h-full pb-safe">
          {items.slice(0, 12).map((item, idx) => (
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
              className="relative w-full max-w-lg bg-[#FAF9F5] rounded-t-[32px] p-6 shadow-2xl flex flex-col gap-6 z-10 pb-safe pb-8"
            >
              {/* Header section drawer title */}
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="text-xl font-bold text-neutral-800 flex items-center gap-2">
                  <Settings size={20} className={activeTheme.textClass} /> Settings
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditingMainTitle(false)}
                  className="p-1.5 rounded-full bg-neutral-100 text-neutral-500 hover:bg-neutral-200 transition"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Input for Title amendment */}
              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-semibold uppercase text-neutral-400 tracking-wider">
                  App Header Title
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={mainTitleDraft}
                    onChange={(e) => setMainTitleDraft(e.target.value)}
                    placeholder="E.g. Daily Checklist"
                    className="flex-1 px-4 py-3 rounded-2xl bg-white border border-neutral-100 shadow-sm text-neutral-800 font-medium focus:outline-none focus:ring-2 focus:ring-neutral-200"
                  />
                  <button
                    type="button"
                    onClick={handleSaveAppTitle}
                    disabled={!mainTitleDraft.trim()}
                    className="px-5 py-3 rounded-2xl bg-neutral-800 text-white font-medium hover:bg-neutral-900 active:scale-95 transition-all text-sm flex items-center gap-1.5 shadow"
                  >
                    <Save size={16} /> Save
                  </button>
                </div>
              </div>

              {/* Themes adjustment settings description */}
              <div className="flex flex-col gap-1 bg-neutral-100/40 p-4 rounded-2xl border border-neutral-100/60">
                <span className="text-[12px] font-semibold uppercase text-neutral-400 tracking-wider">
                  🎨 Daily Theme Accent
                </span>
                <p className="text-[12.5px] font-medium text-neutral-600 leading-normal">
                  A gorgeous highlight color is automatically picked at random every morning! We make sure the color never repeats the next day to keep your experience fresh and exciting.
                </p>
              </div>

              {/* Reminders Section */}
              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-semibold uppercase text-neutral-400 tracking-wider">
                  ⏰ Reminders
                </label>
                <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-neutral-100 shadow-sm">
                  <div className="flex flex-col gap-0.5 max-w-[75%] font-sans">
                    <span className="text-[14px] font-bold text-neutral-800">2-Hour Idle Alert</span>
                    <p className="text-[11.5px] text-neutral-500 leading-normal font-sans">
                      Reminds you every 2 hours if you haven't checked any tasks off your list yet today.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleReminder}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none
                      ${reminderEnabled ? "bg-neutral-800" : "bg-neutral-200"}
                    `}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out
                        ${reminderEnabled ? "translate-x-5" : "translate-x-0"}
                      `}
                    />
                  </button>
                </div>
              </div>

              {/* Safety, Backup, Reset control items */}
              <div className="flex flex-col gap-3 pt-2">
                <label className="text-[13px] font-semibold uppercase text-neutral-400 tracking-wider">
                  Safety Backup & Recovery
                </label>
                <p className="text-[12px] text-neutral-400 leading-normal mb-1">
                  Keep backup copies of your task list in case your browser cache is reset. Ideal for child checklist protection.
                </p>

                <div className="grid grid-cols-2 gap-3 font-sans">
                  <button
                    type="button"
                    onClick={handleSaveBackup}
                    className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-muted/60 border border-neutral-100 text-neutral-700 bg-white hover:bg-neutral-50 active:scale-95 transition-all text-sm font-semibold shadow-sm"
                  >
                    <Save size={16} className="text-neutral-500" /> Backup List
                  </button>

                  <button
                    type="button"
                    onClick={handleRestoreBackup}
                    disabled={backupData.length === 0}
                    className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border text-sm font-semibold shadow-sm active:scale-95 transition-all
                      ${backupData.length === 0
                        ? "bg-neutral-50 text-neutral-300 border-neutral-100 cursor-not-allowed"
                        : "bg-orange-50/50 border-orange-100 text-orange-600 hover:bg-orange-100/50"
                      }
                    `}
                  >
                    <RefreshCw size={15} className={backupData.length === 0 ? "text-neutral-200" : "text-orange-500"} /> Restore
                  </button>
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
              className="relative w-full max-w-lg bg-[#FAF9F5] rounded-t-[32px] p-6 shadow-2xl flex flex-col gap-5 z-10 pb-safe pb-8"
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
              className="relative w-full max-w-sm bg-white rounded-[35px] p-8 text-center shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] z-10 flex flex-col items-center justify-center gap-4"
            >
              {/* Pulsing Sparkle Crown icon */}
              <motion.div
                animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.1, 0.95, 1] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="text-8xl select-none filter drop-shadow-md"
              >
                🎉
              </motion.div>

              <div className="flex flex-col gap-1.5">
                <h2 className="text-3xl font-bold font-sans tracking-tight text-neutral-800">
                  All Done!
                </h2>
                <p className="text-[15px] font-medium text-neutral-500 leading-relaxed font-sans">
                  You've completed everything for today!
                </p>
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
