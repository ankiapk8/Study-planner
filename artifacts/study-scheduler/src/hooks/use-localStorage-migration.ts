import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useUpsertTopics, getGetAllTopicsQueryKey } from "@workspace/api-client-react";
import { type Topic } from "@/lib/topics";

const MIGRATION_FLAG = "topics_migrated_v1";

const ALL_STORAGE_KEYS = [
  "dermatology", "family", "emergency", "forensic", "radiology",
  "psychiatric",
  "ent", "ophthalmology", "orthopedic", "neurosurgery", "urology",
  "pediatric",
  "gynecology", "obstetric",
];

function readLocalStorageTopics(): Record<string, Topic[]> {
  const result: Record<string, Topic[]> = {};
  for (const key of ALL_STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(`topics-${key}`);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        result[key] = parsed as Topic[];
      }
    } catch {
    }
  }
  return result;
}

export function useLocalStorageMigration(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  const migrating = useRef(false);
  const { mutate: upsertTopics } = useUpsertTopics({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAllTopicsQueryKey() });
      },
    },
  });

  useEffect(() => {
    if (!isAuthenticated) return;
    if (migrating.current) return;

    try {
      if (localStorage.getItem(MIGRATION_FLAG)) return;
    } catch {
      return;
    }

    const legacyTopics = readLocalStorageTopics();
    const entries = Object.entries(legacyTopics);
    if (entries.length === 0) {
      try { localStorage.setItem(MIGRATION_FLAG, "1"); } catch {}
      return;
    }

    migrating.current = true;

    let remaining = entries.length;
    for (const [storageKey, topics] of entries) {
      upsertTopics(
        { storageKey, data: { topics } },
        {
          onSuccess: () => {
            remaining -= 1;
            if (remaining === 0) {
              for (const key of ALL_STORAGE_KEYS) {
                try { localStorage.removeItem(`topics-${key}`); } catch {}
              }
              try { localStorage.setItem(MIGRATION_FLAG, "1"); } catch {}
              migrating.current = false;
            }
          },
          onError: () => {
            remaining -= 1;
            if (remaining === 0) migrating.current = false;
          },
        },
      );
    }
  }, [isAuthenticated, upsertTopics, queryClient]);
}
