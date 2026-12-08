import { useMemo } from "react";
import { useAppData } from "../providers/AppData";
import { useAgendaNavigation } from "./useAgendaNavigation";

export function useAgenda() {
  const app = useAppData();
  const nav = useAgendaNavigation();
  const allEvents = app.agenda.data;

  const weekEvents = useMemo(() => {
    const startWeek = new Date(nav.currentDay);
    const endWeek = new Date(nav.currentDay);
    endWeek.setDate(endWeek.getDate() + 6);
    endWeek.setHours(23, 59, 59, 999);

    return allEvents.filter(
      (event) => event.start >= startWeek && event.start <= endWeek,
    );
  }, [allEvents, nav.currentDay]);

  return {
    allEvents,
    weekEvents,
    loading: !app.ready || app.agenda.status === "loading",
    error: app.agenda.error,
    ...nav,
    refresh: app.refresh,
  };
}
