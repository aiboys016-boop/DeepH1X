"use client";

import { useState } from "react";
import { Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useCustomUnits } from "@/hooks/useCustomUnits";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface UnitSelectProps {
  id?: string;
  pharmacyId?: string | null;
  value: string;
  onChange: (nextUnit: string) => void;
  className?: string;
  canManage?: boolean;
}

export default function UnitSelect({
  id,
  pharmacyId,
  value,
  onChange,
  className = "",
  canManage = true,
}: UnitSelectProps) {
  const { units, addUnit, renameUnit, removeUnit, resetUnits } = useCustomUnits(pharmacyId);
  const [manageOpen, setManageOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const options = value && !units.includes(value) ? [value, ...units] : units;

  const handleAdd = () => {
    const added = addUnit(draft);
    if (!added) return;
    onChange(added);
    setDraft("");
  };

  const handleSaveRename = (oldName: string) => {
    const renamed = renameUnit(oldName, editDraft);
    if (renamed && value === oldName) onChange(renamed);
    setEditing(null);
    setEditDraft("");
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-1.5">
        <select
          id={id}
          className={`h-10 min-w-0 flex-1 rounded-md border bg-background px-2.5 text-sm ${className}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        {canManage && (
          <button
            type="button"
            title="Add or edit units"
            aria-label="Add or edit units"
            onClick={() => setManageOpen((v) => !v)}
            className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-md border bg-background text-slate-600 hover:bg-muted hover:text-foreground"
          >
            {manageOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {canManage && manageOpen && (
        <div className="absolute right-0 z-40 mt-1.5 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-300 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-900">Custom Units</p>
            <button
              type="button"
              onClick={resetUnits}
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="mb-2.5 flex gap-1.5">
            <Input
              className="h-8 text-xs"
              placeholder="e.g. Dropper 10ml, Kit, Ampoule"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
            />
            <Button type="button" size="sm" className="h-8 shrink-0 px-2.5 text-xs" onClick={handleAdd}>
              Add
            </Button>
          </div>

          <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
            {units.map((u) => (
              <div
                key={u}
                className="flex items-center justify-between gap-1.5 rounded border border-slate-100 bg-slate-50/70 px-2 py-1 text-xs"
              >
                {editing === u ? (
                  <>
                    <Input
                      className="h-6 flex-1 bg-white px-1.5 text-xs"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSaveRename(u);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-white"
                      onClick={() => handleSaveRename(u)}
                    >
                      Save
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="flex-1 truncate text-left font-medium text-slate-800 hover:text-primary"
                      onClick={() => {
                        onChange(u);
                        setManageOpen(false);
                      }}
                    >
                      {u}
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit ${u}`}
                      onClick={() => {
                        setEditing(u);
                        setEditDraft(u);
                      }}
                      className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${u}`}
                      disabled={units.length <= 1}
                      onClick={() => {
                        removeUnit(u);
                        if (value === u) {
                          const fallback = units.find((x) => x !== u);
                          if (fallback) onChange(fallback);
                        }
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
