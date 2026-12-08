import { useState, useMemo, useCallback } from "react";

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date: Date) {
  const d = startOfDay(date);
  const day = d.getDay();
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  return d;
}

/** Shared week/day agenda navigation state without nested state updaters. */
export function useAgendaNavigation() {
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [currentDay, setCurrentDay] = useState<Date>(() =>
    startOfWeek(new Date()),
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    startOfDay(new Date()),
  );

  const endOfWeek = useMemo(() => {
    const end = new Date(currentDay);
    end.setDate(currentDay.getDate() + 5);
    return end;
  }, [currentDay]);

  const changeDate = useCallback(
    (offset: number) => {
      if (viewMode === "week") {
        setCurrentDay((prev) => {
          const next = new Date(prev);
          next.setDate(next.getDate() + offset);
          return next;
        });
        return;
      }
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + offset);
      setSelectedDate(next);
      const monday = startOfWeek(next);
      if (monday.getTime() !== currentDay.getTime()) {
        setCurrentDay(monday);
      }
    },
    [viewMode, selectedDate, currentDay],
  );

  const toggleViewMode = useCallback(() => {
    const nextMode = viewMode === "week" ? "day" : "week";
    setViewMode(nextMode);
    if (nextMode === "day") {
      const today = startOfDay(new Date());
      const startWeek = new Date(currentDay);
      const endWeek = new Date(currentDay);
      endWeek.setDate(endWeek.getDate() + 6);
      setSelectedDate(
        today >= startWeek && today <= endWeek ? today : new Date(currentDay),
      );
    }
  }, [viewMode, currentDay]);

  const goToToday = useCallback(() => {
    const now = new Date();
    setCurrentDay(startOfWeek(now));
    setSelectedDate(startOfDay(now));
  }, []);

  return {
    viewMode,
    currentDay,
    selectedDate,
    endOfWeek,
    changeDate,
    toggleViewMode,
    goToToday,
  };
}
