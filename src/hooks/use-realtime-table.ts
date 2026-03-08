"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { subscribeToTable, type SubscriptionConfig } from "@/lib/supabase/realtime";
import type { Database } from "@/lib/supabase/types";

type TableName = keyof Database["public"]["Tables"];
type TableRow<T extends TableName> = Database["public"]["Tables"][T]["Row"];

interface UseRealtimeTableOptions<T extends TableName> {
  table: T;
  event?: SubscriptionConfig<T>["event"];
  filter?: string;
  initialData?: TableRow<T>[];
  /** Primary key field used to identify records. Defaults to "id". */
  primaryKey?: keyof TableRow<T>;
}

interface UseRealtimeTableReturn<T extends TableName> {
  /** Current list of records, updated in real-time */
  data: TableRow<T>[];
  /** Whether the subscription is active */
  isSubscribed: boolean;
  /** Manually update the data (e.g., after a fetch) */
  setData: (data: TableRow<T>[]) => void;
}

/**
 * React hook that subscribes to Postgres Changes on a table and
 * maintains a live-updating array of records.
 *
 * Handles INSERT (appends), UPDATE (replaces matching record),
 * and DELETE (removes matching record) automatically.
 *
 * @example
 * ```tsx
 * function LiveQuizList() {
 *   const { data: quizzes, isSubscribed } = useRealtimeTable({
 *     table: "quizzes",
 *     filter: "status=eq.live",
 *     initialData: [],
 *   });
 *
 *   return (
 *     <ul>
 *       {quizzes.map(q => <li key={q.id}>{q.title}</li>)}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useRealtimeTable<T extends TableName>(
  options: UseRealtimeTableOptions<T>
): UseRealtimeTableReturn<T> {
  const { table, event = "*", filter, initialData = [], primaryKey = "id" as keyof TableRow<T> } = options;
  const [data, setData] = useState<TableRow<T>[]>(initialData);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const dataRef = useRef(data);

  // Keep ref in sync so callbacks always see latest data
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    setIsSubscribed(true);

    const unsubscribe = subscribeToTable<T>({
      table,
      event,
      filter,
      onInsert: (record) => {
        setData((prev) => {
          // Avoid duplicates
          const exists = prev.some((r) => r[primaryKey] === record[primaryKey]);
          return exists ? prev : [...prev, record];
        });
      },
      onUpdate: (record) => {
        setData((prev) =>
          prev.map((r) => (r[primaryKey] === record[primaryKey] ? record : r))
        );
      },
      onDelete: (old) => {
        if (old[primaryKey] !== undefined) {
          setData((prev) =>
            prev.filter((r) => r[primaryKey] !== old[primaryKey])
          );
        }
      },
    });

    return () => {
      setIsSubscribed(false);
      unsubscribe();
    };
  }, [table, event, filter, primaryKey]);

  return { data, isSubscribed, setData };
}
