"use client";

import { useState, useRef, useEffect } from "react";
import { X, Loader2 } from "lucide-react";

import {
  SIGNATURE_FONT_OPTIONS,
  type SignatureModalProps,
} from "@/types/components/signature-modal";

export type { SignatureModalProps } from "@/types/components/signature-modal";

export function SignatureModal({
  open,
  onClose,
  onSave,
  profileName = "",
}: SignatureModalProps) {
  const [activeTab, setActiveTab] = useState<"type" | "draw" | "upload">("type");
  const [typedName, setTypedName] = useState(() => profileName.trim());
  const [selectedFont, setSelectedFont] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open && activeTab === "draw" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }, [open, activeTab]);

  const getPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    const scaleX = canvas.width / r.width;
    const scaleY = canvas.height / r.height;
    return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pos = getPos(e);
    if (pos) lastPos.current = pos;
    setDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const pos = getPos(e);
    if (!ctx || !pos) return;
    if (lastPos.current) {
      ctx.beginPath();
      ctx.moveTo(lastPos.current.x, lastPos.current.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    }
    lastPos.current = pos;
  };

  const handleMouseUp = () => {
    setDrawing(false);
    lastPos.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setUploadedFile(null);
    setTypedName("");
  };

  const handleSave = () => {
    if (activeTab === "type") {
      if (!typedName.trim()) {
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 120;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const font = SIGNATURE_FONT_OPTIONS[selectedFont];
        ctx.font = `${font.style.fontSize} ${font.style.fontFamily}`;
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(typedName, canvas.width / 2, canvas.height / 2);
      }
      const dataUrl = canvas.toDataURL("image/png");
      onSave(dataUrl);
    } else if (activeTab === "draw") {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL("image/png");
      onSave(dataUrl);
    } else if (activeTab === "upload" && uploadedFile) {
      onSave(uploadedFile);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      alert("File size should not exceed 6MB");
      return;
    }
    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      setUploadedFile(reader.result as string);
      setUploading(false);
    };
    reader.onerror = () => {
      setUploading(false);
      alert("Failed to read file");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-slate-900">
            {activeTab === "type"
              ? "Type Your Signature"
              : activeTab === "draw"
                ? "Draw Your Signature"
                : "Upload Your Signature"}
          </h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-6">
          <div className="flex gap-1">
            {(["type", "draw", "upload"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab);
                  handleClear();
                }}
                className={`px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab
                    ? "border-b-2 border-blue-600 text-blue-600"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === "type" && (
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Name
                </label>
                <input
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Signature Style
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {SIGNATURE_FONT_OPTIONS.map((font, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedFont(idx)}
                      className={`rounded-xl border-2 p-4 text-center transition-all ${
                        selectedFont === idx
                          ? "border-blue-600 bg-blue-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div style={font.style} className="text-slate-900">
                        {typedName || "Your Name"}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "draw" && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-2">
                <canvas
                  ref={canvasRef}
                  width={400}
                  height={120}
                  className="w-full cursor-crosshair border border-slate-200 rounded-lg bg-white touch-none"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={handleMouseUp}
                />
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="text-sm text-slate-600 hover:text-slate-900 hover:underline"
              >
                Clear
              </button>
            </div>
          )}

          {activeTab === "upload" && (
            <div className="space-y-4">
              <label className="flex h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 transition-colors hover:bg-slate-100">
                {uploading ? (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
                    <span className="text-sm text-slate-500">Uploading...</span>
                  </div>
                ) : uploadedFile ? (
                  <div className="space-y-2">
                    <img
                      src={uploadedFile}
                      alt="Signature"
                      className="mx-auto max-h-32 rounded-lg border border-slate-200"
                    />
                    <span className="text-sm text-slate-600">Click to change</span>
                  </div>
                ) : (
                  <>
                    <div className="mb-2 h-12 w-12 rounded-full bg-slate-200" />
                    <span className="font-medium text-slate-700">
                      Drag Files or Click to Browse
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      Max image size: 6MB
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
              </label>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={
              (activeTab === "type" && !typedName.trim()) ||
              (activeTab === "upload" && !uploadedFile) ||
              uploading
            }
            className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Use Signature
          </button>
        </div>
      </div>
    </div>
  );
}
