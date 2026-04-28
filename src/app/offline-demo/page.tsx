"use client";

import { useState, type FormEvent } from "react";

import { useCreateDemoItemMutation, useDemoItemsQuery } from "@/lib/demo-items-query";
import { useOnlineStatus } from "@/lib/online-status";

export default function OfflineDemoPage() {
  const { online } = useOnlineStatus();
  const { data, isLoading, isFetching } = useDemoItemsQuery();
  const createMutation = useCreateDemoItemMutation();

  const [text, setText] = useState("");
  const saving = createMutation.isPending;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;

    await createMutation.mutateAsync(value);
    setText("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex max-w-2xl flex-col gap-8 p-6">
        <header className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">
            Offline / Online Demo (Dexie + Axios)
          </h1>
          <p className="text-sm text-muted-foreground">
            Add items while you are online or offline. Items are written to IndexedDB
            immediately. When you go back online, pending changes are synced to the API
            and marked as&nbsp;“Synced”.
          </p>
        </header>

        <section className="flex flex-wrap items-center gap-4 rounded-lg border bg-card p-4 text-sm">
          <span>
            Status:{" "}
            <span
              className={
                online ? "font-medium text-emerald-600" : "font-medium text-red-600"
              }
            >
              {online ? "Online" : "Offline"}
            </span>
          </span>
          {data && (
            <span className="text-muted-foreground">
              Pending sync: <span className="font-medium">{data.pendingCount}</span>{" "}
              change
              {data.pendingCount === 1 ? "" : "s"}
            </span>
          )}
          {isFetching && (
            <span className="text-xs text-muted-foreground">
              Refreshing local view…
            </span>
          )}
          <span className="text-muted-foreground">
            Try: turn off your network, add items, then reconnect.
          </span>
        </section>

        <section className="rounded-lg border bg-card p-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              className="flex-1 rounded-md border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="New demo item..."
            />
            <button
              type="submit"
              disabled={saving || !text.trim()}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Add item"}
            </button>
          </form>
        </section>

        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            Local items (IndexedDB)
          </h2>
          {isLoading && <p className="text-sm text-muted-foreground">Loading items…</p>}
          {!isLoading && data && data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No items yet. Add one above.
            </p>
          ) : !isLoading && data ? (
            <ul className="space-y-2 text-sm">
              {data.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded-md border bg-background px-3 py-2"
                >
                  <span>{item.text}</span>
                  <span
                    className={
                      item.synced
                        ? "text-xs font-medium text-emerald-600"
                        : "text-xs font-medium text-amber-600"
                    }
                  >
                    {item.synced ? "Synced" : "Pending"}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </main>
    </div>
  );
}
