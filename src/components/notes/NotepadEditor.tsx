import { Loader2 } from "lucide-react";
import { useState } from "react";
import ReactQuill from "react-quill-new";

export function NotepadEditor({
  initialText,
  onSave,
  isSaving,
  hideSave = false,
}: {
  initialText: string;
  onSave: (text: string) => void;
  isSaving: boolean;
  hideSave?: boolean;
}) {
  const [value, setValue] = useState(initialText);

  return (
    <div className="flex flex-col gap-4">
      <ReactQuill
        theme="snow"
        value={value}
        onChange={(v) => {
          setValue(v);
          onSave(v); // sync to form on every change
        }}
        modules={{
          toolbar: [
            ["bold", "italic", "underline", "strike"],
            [{ list: "ordered" }, { list: "bullet" }],
            ["clean"],
          ],
        }}
        formats={["bold", "italic", "underline", "strike", "list"]}
        style={{ minHeight: "300px" }}
      />
      {!hideSave && (
        <div>
          <button
            type="button"
            onClick={() => onSave(value)}
            disabled={isSaving}
            className="inline-flex min-h-[44px] touch-manipulation items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save
          </button>
        </div>
      )}
    </div>
  );
}
