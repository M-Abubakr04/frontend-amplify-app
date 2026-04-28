"use client";

import React from "react";

export function renderProtocolValue(val: unknown): React.ReactNode {
  if (val == null || val === "") return null;
  if (typeof val === "string") return <p className="text-sm text-slate-700">{val}</p>;
  if (Array.isArray(val)) {
    return (
      <ul className="list-disc pl-5 space-y-1">
        {val.map((item, i) => (
          <li key={i} className="text-sm text-slate-700">
            {typeof item === "string" ? item : JSON.stringify(item)}
          </li>
        ))}
      </ul>
    );
  }
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    return (
      <div className="space-y-1">
        {obj.text != null && (
          <p className="text-sm text-slate-700">{String(obj.text)}</p>
        )}
        {Array.isArray(obj.content) && obj.content.length > 0 && (
          <ul className="list-disc pl-5 space-y-1">
            {obj.content.map((item, i) => (
              <li key={i} className="text-sm text-slate-700">
                {String(item)}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  return <p className="text-sm text-slate-700">{String(val)}</p>;
}
