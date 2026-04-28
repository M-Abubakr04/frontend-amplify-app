"use client";

import Link from "next/link";
import { Check, Pencil, Trash2 } from "lucide-react";
import { formatDisplayTime, getPersonName } from "@/helpers/calendar";
import type { EventCardProps } from "@/types/events";

export function EventCard({ event, onEdit, onDelete, onComplete }: EventCardProps) {
  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
      <div>
        <h3 className="truncate font-bold">
          <button
            type="button"
            onClick={() => onEdit(event.id)}
            className="text-left text-slate-900 hover:text-blue-600"
          >
            {event.title}
          </button>
        </h3>
        <div className="mt-4">
          <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
            <span className="font-bold">Start:</span>{" "}
            {formatDisplayTime(event.start_at)}
          </p>
          <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
            <span className="font-bold">End:</span> {formatDisplayTime(event.end_at)}
          </p>
          <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
            <span className="font-bold">Profile:</span>{" "}
            {(event.profiles ?? []).length > 0
              ? (event.profiles ?? []).map((p, i) => (
                  <span key={p.id}>
                    {i > 0 && ", "}
                    <Link
                      href={`/profile/${p.profile_id ?? p.id}/overview`}
                      className="underline-offset-2 hover:text-blue-600 hover:underline"
                    >
                      {[p.first_name, p.last_name].filter(Boolean).join(" ")}
                    </Link>
                  </span>
                ))
              : "—"}
          </p>
          <p className="mt-1 line-clamp-2 h-8 text-xs text-slate-500">
            <span className="font-bold">User:</span> {getPersonName(event.users)}
          </p>
        </div>
      </div>
      <div className="mt-0 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-bold uppercase tracking-tight text-slate-400">
            Status
          </span>
          <div className="flex flex-wrap gap-1">
            <div
              className={`flex h-6 items-center justify-center whitespace-nowrap rounded-full px-2 text-[10px] font-bold ring-1 ring-white shadow-sm ${event.is_completed ? "bg-emerald-100 text-emerald-600" : "bg-blue-100 text-blue-600"}`}
            >
              {event.is_completed ? "Completed" : "Scheduled"}
            </div>
          </div>
        </div>
        <div className="flex gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
          {!event.is_completed && (
            <button
              type="button"
              title="Mark as complete"
              onClick={() => onComplete(event.id)}
              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-600"
            >
              <Check className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            title="Edit"
            onClick={() => onEdit(event.id)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Delete"
            onClick={() => onDelete(event.id)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
