"use client";

import type { TestingFieldsProps } from "@/types/metrics";
import { cn } from "@/lib/utils";

export function TestingFields({ fields, data, onChange, errors }: TestingFieldsProps) {
  return (
    <div className="space-y-4">
      {fields.map((item, idx) => {
        if (item.name === "testDate" || item.name === "id") return null;

        if (item.fields && Object.keys(item.fields).length > 0) {
          const fieldVals = Object.values(item.fields);
          return (
            <div key={idx} className="space-y-2">
              {item.img && <img src={item.img} alt="" className="w-full rounded-lg" />}
              <div className="grid grid-cols-2 gap-4">
                {fieldVals.map((fv, fi) => (
                  <div key={fi} className="space-y-1">
                    <p className="text-xs font-bold text-slate-500">
                      {fi === 0 ? "L" : "R"}
                    </p>
                    {(fv.values ?? []).map((v, vi) => (
                      <label
                        key={vi}
                        className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name={fv.name}
                          value={String(v)}
                          checked={data[fv.name] === String(v)}
                          onChange={() => onChange(fv.name, String(v))}
                          className="accent-blue-600"
                        />
                        {fv.desc?.[vi] ?? String(v)}
                      </label>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (item.groups && item.groups.length > 0) {
          return (
            <div key={idx} className="space-y-3">
              {item.group_title && (
                <p className="text-sm font-semibold text-slate-800">
                  {item.group_title}
                </p>
              )}
              {item.groups.map((grp, gi) => (
                <div key={gi} className="space-y-2">
                  {grp.subtitle && (
                    <p className="text-xs font-medium text-slate-500">{grp.subtitle}</p>
                  )}
                  {grp.img && (
                    <img src={grp.img} alt="" className="w-full rounded-lg" />
                  )}
                  {(Array.isArray(grp.fields)
                    ? grp.fields
                    : Object.values(grp.fields)
                  ).map((f, fi) => (
                    <label
                      key={fi}
                      className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={data[f.name] === "1" || data[f.name] === "true"}
                        onChange={(e) => onChange(f.name, e.target.checked ? "1" : "0")}
                        className="h-4 w-4 rounded accent-blue-600"
                      />
                      {f.name}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          );
        }

        if (item.type === "checkbox") {
          return (
            <label
              key={idx}
              className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={data[item.name] === "1" || data[item.name] === "true"}
                onChange={(e) => onChange(item.name, e.target.checked ? "1" : "0")}
                className="h-4 w-4 rounded accent-blue-600"
              />
              {item.label}
            </label>
          );
        }

        return (
          <div key={idx} className="space-y-1">
            <label className="text-sm font-medium text-slate-700">{item.label}</label>
            {item.img && <img src={item.img} alt="" className="w-full rounded-lg" />}
            <input
              type={item.type === "time" ? "text" : "number"}
              placeholder={item.type === "time" ? "hh:mm:ss" : ""}
              value={data[item.name] ?? ""}
              onChange={(e) => onChange(item.name, e.target.value)}
              className={cn(
                "w-full rounded-xl border px-3 py-2 text-sm outline-none transition focus:ring-2 focus:ring-blue-500/20",
                errors[item.name]
                  ? "border-rose-400 focus:border-rose-400"
                  : "border-slate-200 focus:border-blue-500",
              )}
            />
            {errors[item.name] && (
              <p className="text-xs text-rose-500">{errors[item.name]}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
