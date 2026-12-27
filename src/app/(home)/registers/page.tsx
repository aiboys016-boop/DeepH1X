"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Download,
  Eye,
  LayoutGrid,
  Minus,
  NotebookPen,
  Pencil,
  Plus,
  PlusCircle,
  Printer,
  Thermometer,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import useAuth from "@/hooks/use-auth";
import { can } from "@/lib/roles";
import { useLanguage } from "@/lib/i18n";
import { localIsoDate } from "@/lib/local-date";
import {
  columnSum,
  exportCustomRegisterCsv,
  REGISTER_TEMPLATES,
  useCustomRegisters,
  type CustomColumnType,
  type CustomRegister,
  type CustomRegisterEntry,
  type RegisterTemplate,
} from "@/hooks/useCustomRegisters";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import QuickDateChips from "@/components/deeph1x/quick-date-chips";

function fmtINDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

const TEMPLATE_STYLE: Record<string, { icon: typeof CalendarClock; bg: string; fg: string }> = {
  expiry: { icon: CalendarClock, bg: "bg-amber-50", fg: "text-amber-700" },
  fridge: { icon: Thermometer, bg: "bg-sky-50", fg: "text-sky-700" },
  general: { icon: ClipboardList, bg: "bg-teal-50", fg: "text-teal-700" },
};

export default function CustomRegistersPage() {
  const { currentPharmacy, role, loading: authLoading } = useAuth();
  const canWrite = !authLoading && can(role, "register.write");
  const { t, lang } = useLanguage();
  const store = useCustomRegisters(currentPharmacy?.id);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCols, setNewCols] = useState<string[]>(["Item / Details", "Qty", "Remarks"]);
  const [colDraft, setColDraft] = useState("");

  const [search, setSearch] = useState("");
  const [mobileView, setMobileView] = useState<"cards" | "notebook">("cards");
  const [formOpen, setFormOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [entryDate, setEntryDate] = useState(() => localIsoDate());
  const [entryValues, setEntryValues] = useState<Record<string, string>>({});
  const [pdfViewOpen, setPdfViewOpen] = useState(false);
  const [pdfZoom, setPdfZoom] = useState(100);
  const [showColManager, setShowColManager] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [newColType, setNewColType] = useState<CustomColumnType>("text");
  const [showTrash, setShowTrash] = useState(false);

  const handleDeleteEntry = (registerId: string, entryId: string) => {
    const removed = store.deleteEntry(registerId, entryId);
    if (!removed) return;
    toast(
      (tObj) => (
        <div className="flex items-center gap-3 text-sm">
          <span>Removed entry #{removed.serial}</span>
          <button
            type="button"
            className="rounded-md bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
            onClick={() => {
              store.restoreEntry(removed.id);
              toast.dismiss(tObj.id);
              toast.success(`Restored entry #${removed.serial}`);
            }}
          >
            {t("sbUndo")}
          </button>
        </div>
      ),
      { duration: 6000 }
    );
  };

  const activeBook: CustomRegister | null = useMemo(
    () => store.registers.find((r) => r.id === activeId) ?? null,
    [store.registers, activeId]
  );

  useEffect(() => {
    if (!pdfViewOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPdfViewOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pdfViewOpen]);

  const filteredEntries = useMemo(() => {
    if (!activeBook) return [];
    const q = search.trim().toLowerCase();
    const list = !q
      ? activeBook.entries
      : activeBook.entries.filter((e) =>
          [String(e.serial), e.date, ...Object.values(e.values)].join(" ").toLowerCase().includes(q)
        );
    return [...list].sort((a, b) => a.serial - b.serial);
  }, [activeBook, search]);

  const applyTemplate = (tpl: RegisterTemplate) => {
    setNewName(lang === "hi" ? tpl.nameHi : tpl.name);
    setNewDesc(lang === "hi" ? tpl.descriptionHi : tpl.description);
    setNewCols([...tpl.columns]);
    setCreating(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startBlank = () => {
    setNewName("");
    setNewDesc("");
    setNewCols(["Item / Details", "Qty", "Remarks"]);
    setCreating(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addCol = () => {
    const clean = colDraft.trim();
    if (!clean) return;
    if (newCols.length >= 20) {
      toast.error(lang === "hi" ? "अधिकतम 20 कॉलम रख सकते हैं।" : "Maximum 20 columns allowed.");
      return;
    }
    setNewCols((prev) => [...prev, clean]);
    setColDraft("");
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error(lang === "hi" ? "रजिस्टर का नाम लिखें।" : "Please enter a register name.");
      return;
    }
    if (newCols.length === 0) {
      toast.error(lang === "hi" ? "कम से कम 1 कॉलम जोड़ें।" : "Add at least 1 column.");
      return;
    }
    const created = store.createRegister(newName, newDesc, newCols);
    toast.success(lang === "hi" ? `"${created.name}" तैयार हो गया।` : `"${created.name}" created.`);
    setCreating(false);
    setNewName("");
    setNewDesc("");
    setNewCols(["Item / Details", "Qty", "Remarks"]);
    setActiveId(created.id);
    setFormOpen(true);
    setEditingEntryId(null);
    setEntryValues({});
  };

  const startNewEntry = () => {
    setEditingEntryId(null);
    setEntryDate(localIsoDate());
    setEntryValues({});
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startEditEntry = (entry: CustomRegisterEntry) => {
    setEditingEntryId(entry.id);
    setEntryDate(entry.date);
    setEntryValues({ ...entry.values });
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook) return;
    const hasValue = activeBook.columns.some((c) => (entryValues[c.id] ?? "").trim());
    if (!hasValue) {
      toast.error(lang === "hi" ? "कम से कम एक कॉलम भरें।" : "Fill at least one field.");
      return;
    }
    const cleaned: Record<string, string> = {};
    for (const c of activeBook.columns) cleaned[c.id] = (entryValues[c.id] ?? "").trim();

    if (editingEntryId) {
      store.updateEntry(activeBook.id, editingEntryId, entryDate, cleaned);
      toast.success(lang === "hi" ? "एंट्री अपडेट हो गई।" : "Entry updated.");
      setEditingEntryId(null);
      setFormOpen(false);
    } else {
      store.addEntry(activeBook.id, entryDate, cleaned);
      toast.success(lang === "hi" ? "एंट्री जुड़ गई।" : "Entry added.");
    }
    setEntryValues({});
  };

  const handleDeleteBook = (book: CustomRegister) => {
    if (confirmDeleteId !== book.id) {
      setConfirmDeleteId(book.id);
      return;
    }
    store.deleteRegister(book.id);
    setConfirmDeleteId(null);
    if (activeId === book.id) setActiveId(null);
    toast.success(lang === "hi" ? "रजिस्टर हट गया।" : "Register deleted.");
  };

  const handlePrint = () => {
    if (!activeBook) return;
    const prev = document.title;
    document.title = activeBook.name.replace(/[^a-zA-Z0-9]+/g, "-");
    window.print();
    setTimeout(() => {
      document.title = prev;
    }, 500);
  };

  // --- OPEN NOTEBOOK VIEW ---
  if (activeBook) {
    const nextSerial = activeBook.entries.reduce((m, e) => Math.max(m, e.serial), 0) + 1;
    const blankRows = filteredEntries.length > 0 && filteredEntries.length < 6 ? Math.min(2, 6 - filteredEntries.length) : 0;

    return (
      <main className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => {
                setActiveId(null);
                setSearch("");
                setFormOpen(false);
                setEditingEntryId(null);
                setConfirmDeleteId(null);
                setEntryValues({});
              }}
              className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> {t("cRegBack")}
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{activeBook.name}</h1>
              <Badge variant="outline" className="bg-white text-[11px]">{t("cRegBadge")}</Badge>
            </div>
            {activeBook.description && (
              <p className="mt-0.5 text-sm text-muted-foreground">{activeBook.description}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {canWrite && (
              <>
                <Button size="sm" onClick={startNewEntry}>
                  <Plus className="mr-1.5 h-4 w-4" /> {t("cRegAddEntry")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white"
                  onClick={() => setShowColManager((v) => !v)}
                >
                  <PlusCircle className="mr-1.5 h-4 w-4" /> Columns ({activeBook.columns.length})
                </Button>
              </>
            )}
            <Button
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => {
                setPdfZoom(window.innerWidth < 640 ? 36 : 100);
                setPdfViewOpen(true);
              }}
            >
              <Eye className="mr-1.5 h-4 w-4" /> {lang === "hi" ? "PDF प्रीव्यू" : "View as PDF"}
            </Button>
            <Button variant="outline" size="sm" className="bg-white" onClick={() => exportCustomRegisterCsv(activeBook)}>
              <Download className="mr-1.5 h-4 w-4" /> CSV
            </Button>
            <Button variant="outline" size="sm" className="bg-white" onClick={handlePrint}>
              <Printer className="mr-1.5 h-4 w-4" /> {t("mNavPrint")}
            </Button>
            {canWrite && (
              <Button
                variant={confirmDeleteId === activeBook.id ? "destructive" : "ghost"}
                size="sm"
                className={confirmDeleteId === activeBook.id ? "" : "text-destructive hover:bg-destructive/10 hover:text-destructive"}
                onClick={() => handleDeleteBook(activeBook)}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                {confirmDeleteId === activeBook.id
                  ? (lang === "hi" ? "पक्का हटाएँ?" : "Confirm Delete")
                  : t("cRegDelete")}
              </Button>
            )}
          </div>
        </div>

        {/* Excel-like Column Manager (add / rename / change type / delete up to 20 columns) */}
        {canWrite && showColManager && (
          <Card className="border-teal-300 bg-white p-4 shadow-sm print:hidden">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">Excel Columns Manager (max 20)</p>
                <p className="text-xs text-muted-foreground">
                  Set any column to <strong>Number</strong> to get automatic <strong>TOTAL / SUM</strong> footer.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close column manager"
                onClick={() => setShowColManager(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {activeBook.columns.map((c) => (
                <div key={c.id} className="flex items-center gap-1.5 rounded-md border bg-slate-50/70 p-1.5">
                  <Input
                    className="h-7 flex-1 bg-white px-2 text-xs"
                    value={c.label}
                    onChange={(e) => store.updateColumn(activeBook.id, c.id, e.target.value, c.type ?? "text")}
                  />
                  <select
                    aria-label={`${c.label} type`}
                    className="h-7 rounded border bg-white px-1.5 text-[11px]"
                    value={c.type ?? "text"}
                    onChange={(e) =>
                      store.updateColumn(activeBook.id, c.id, c.label, e.target.value as CustomColumnType)
                    }
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove ${c.label}`}
                    disabled={activeBook.columns.length <= 1}
                    onClick={() => store.removeColumn(activeBook.id, c.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t pt-3">
              <Input
                className="h-8 w-full max-w-xs text-xs"
                placeholder="New column name (e.g. Amount, Rate, Expiry)"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
              />
              <select
                aria-label="New column type"
                className="h-8 rounded-md border bg-background px-2 text-xs"
                value={newColType}
                onChange={(e) => setNewColType(e.target.value as CustomColumnType)}
              >
                <option value="text">Text</option>
                <option value="number">Number (Auto Sum)</option>
                <option value="date">Date</option>
              </select>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                disabled={activeBook.columns.length >= 20}
                onClick={() => {
                  const clean = newColName.trim();
                  if (!clean) {
                    toast.error("Enter a column name.");
                    return;
                  }
                  store.addColumn(activeBook.id, clean, newColType);
                  setNewColName("");
                  toast.success(`Column "${clean}" added.`);
                }}
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Add Column
              </Button>
            </div>
          </Card>
        )}

        {/* Collapsible Add / Edit Entry Form */}
        {canWrite && (formOpen || activeBook.entries.length === 0) && (
          <Card className="border-slate-300/90 bg-white shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                {editingEntryId ? (
                  <Pencil className="h-4 w-4 text-teal-700" />
                ) : (
                  <PlusCircle className="h-4 w-4 text-teal-700" />
                )}
                {editingEntryId
                  ? (lang === "hi" ? "एंट्री बदलें" : "Edit Entry")
                  : t("cRegAddEntry")}
                {!editingEntryId && (
                  <Badge variant="secondary" className="font-mono text-[11px]">#{nextSerial}</Badge>
                )}
              </CardTitle>
              {activeBook.entries.length > 0 && (
                <button
                  type="button"
                  aria-label="Close form"
                  onClick={() => {
                    setFormOpen(false);
                    setEditingEntryId(null);
                  }}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveEntry} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <Label htmlFor="creg-date" className="text-xs">{lang === "hi" ? "तिथि" : "Date"}</Label>
                    <Input
                      id="creg-date"
                      type="date"
                      className="mt-1 h-9"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                    />
                    <QuickDateChips value={entryDate} onChange={setEntryDate} />
                  </div>
                  {activeBook.columns.map((col) => (
                    <div key={col.id}>
                      <Label htmlFor={`col-${col.id}`} className="text-xs">
                        {col.label}
                        {col.type === "number" && (
                          <span className="ml-1 font-mono text-[10px] font-normal text-teal-700">#</span>
                        )}
                      </Label>
                      <Input
                        id={`col-${col.id}`}
                        type={col.type === "number" ? "number" : col.type === "date" ? "date" : "text"}
                        step={col.type === "number" ? "any" : undefined}
                        className="mt-1 h-9"
                        placeholder={col.label}
                        value={entryValues[col.id] ?? ""}
                        onChange={(e) =>
                          setEntryValues((prev) => ({ ...prev, [col.id]: e.target.value }))
                        }
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm">
                    <Plus className="mr-1.5 h-4 w-4" />
                    {editingEntryId
                      ? (lang === "hi" ? "अपडेट करें" : "Update Entry")
                      : t("cRegSaveEntry")}
                  </Button>
                  {editingEntryId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEditingEntryId(null);
                        setEntryValues({});
                        setFormOpen(false);
                      }}
                    >
                      {t("cancel")}
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Mobile search + Cards | Notebook switcher (hidden in print & PDF view) */}
        <div className="flex items-center gap-2 md:hidden print:hidden">
          <Input
            className="h-9 flex-1 bg-white text-sm"
            placeholder={lang === "hi" ? "खोजें…" : "Search this book…"}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="inline-flex shrink-0 overflow-hidden rounded-md border bg-white p-0.5">
            <button
              type="button"
              aria-label="Card view"
              onClick={() => setMobileView("cards")}
              className={`flex h-8 w-8 items-center justify-center rounded-sm ${
                mobileView === "cards" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Notebook view"
              onClick={() => setMobileView("notebook")}
              className={`flex h-8 w-8 items-center justify-center rounded-sm ${
                mobileView === "notebook" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Cards view */}
        {mobileView === "cards" && !pdfViewOpen && (
          <div className="space-y-2.5 md:hidden print:hidden">
            {filteredEntries.length === 0 && (
              <p className="rounded-xl border border-dashed bg-white py-8 text-center text-sm text-muted-foreground">
                {t("cRegNoEntries")}
              </p>
            )}
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="overflow-hidden rounded-md border border-slate-300 border-l-[4px] border-double border-l-rose-400 bg-[#FFFDF7] text-xs shadow-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-200 bg-[#F3EFE4]/70 px-3 py-1.5">
                  <span className="font-mono font-bold text-[#1B3A6B]">#{entry.serial}</span>
                  <span className="font-mono text-slate-600">{fmtINDate(entry.date)}</span>
                </div>
                <dl className="divide-y divide-slate-200/70">
                  {activeBook.columns.map((c) => (
                    <div key={c.id} className="grid grid-cols-[100px_1fr] gap-2 px-3 py-1.5">
                      <dt className="truncate text-slate-500">{c.label}</dt>
                      <dd className="min-w-0 break-words font-medium text-slate-900">
                        {entry.values[c.id] || "—"}
                      </dd>
                    </div>
                  ))}
                </dl>
                {canWrite && (
                  <div className="flex justify-end gap-1 border-t border-slate-200 bg-slate-50/50 px-2 py-1.5">
                    <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => startEditEntry(entry)}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                      onClick={() => handleDeleteEntry(activeBook.id, entry.id)}
                    >
                      <Trash2 className="mr-1 h-3 w-3" /> Delete
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Authentic Ruled Notebook Sheet + Full-Screen View as PDF overlay */}
        <div
          className={
            pdfViewOpen
              ? "fixed inset-0 z-50 flex flex-col bg-slate-800/95 backdrop-blur-xs print:static print:block print:bg-white"
              : "contents"
          }
        >
          {pdfViewOpen && (
            <div className="flex flex-col gap-2 border-b border-slate-700 bg-slate-900 px-3 py-2 text-white shadow-md sm:flex-row sm:items-center sm:justify-between sm:px-4 print:hidden">
              <div className="flex min-w-0 items-center gap-2.5">
                <Eye className="h-4 w-4 shrink-0 text-teal-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{activeBook.name}.pdf</p>
                  <p className="text-[11px] text-slate-400">
                    A4 Landscape · {filteredEntries.length} {t("regEntries")}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close PDF view"
                  onClick={() => setPdfViewOpen(false)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 sm:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 p-0.5">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setPdfZoom((z) => Math.max(25, z - 15))}
                    className="rounded px-2 py-1 text-slate-200 hover:bg-slate-700"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[44px] text-center font-mono text-xs">{pdfZoom}%</span>
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setPdfZoom((z) => Math.min(140, z + 15))}
                    className="rounded px-2 py-1 text-slate-200 hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Button type="button" size="sm" variant="secondary" className="h-8 text-xs" onClick={handlePrint}>
                  <Printer className="mr-1.5 h-3.5 w-3.5" /> Print / PDF
                </Button>
                <button
                  type="button"
                  aria-label="Close PDF view"
                  onClick={() => setPdfViewOpen(false)}
                  className="hidden h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 sm:inline-flex"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className={pdfViewOpen ? "flex-1 overflow-auto p-4 md:p-8 print:p-0" : "contents"}>
            <Card
              id="print-sheet"
              style={pdfViewOpen && pdfZoom !== 100 ? { zoom: `${pdfZoom}%` } : undefined}
              className={`gap-0 overflow-hidden border-slate-400/80 bg-[#FFFDF7] p-0 shadow-md ${
                pdfViewOpen
                  ? "mx-auto block w-full max-w-[1120px] rounded-sm bg-white shadow-2xl"
                  : mobileView === "cards"
                    ? "hidden md:flex print:block"
                    : "flex print:block"
              }`}
            >
              <div className="border-b-[3px] border-double border-slate-700 bg-gradient-to-b from-slate-50 to-[#FAF6EC] px-4 py-3 text-center print:bg-white">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {currentPharmacy?.name ?? "My Pharmacy"}
                  {currentPharmacy?.license_number ? ` · D.L. No.: ${currentPharmacy.license_number}` : ""}
                  {" · Custom Store Register"}
                </p>
                <h2 className="mt-1 text-base font-extrabold uppercase tracking-[0.1em] text-slate-900">
                  {activeBook.name}
                </h2>
              </div>

              {!pdfViewOpen && (
                <div className="hidden flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/80 px-4 py-2.5 md:flex print:hidden">
                  <Input
                    className="h-9 w-full max-w-xs bg-background text-sm"
                    placeholder={lang === "hi" ? "इस रजिस्टर में खोजें…" : "Search this register…"}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <span className="text-xs text-muted-foreground">
                    {filteredEntries.length} {t("regEntries")}
                  </span>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-400 bg-[#F3EFE4] text-slate-900 print:bg-slate-100">
                      <th className="w-[64px] border-r border-l-[4px] border-double border-r-slate-300 border-l-rose-400 px-2 py-2.5 text-center font-bold print:border-l print:border-l-slate-600">
                        S. No.
                      </th>
                      <th className="w-[98px] border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                        Date
                      </th>
                      {activeBook.columns.map((c) => (
                        <th key={c.id} className="border-r border-slate-300 px-3 py-2.5 text-left font-bold">
                          {c.label}
                        </th>
                      ))}
                      {!pdfViewOpen && (
                        <th className="w-[74px] px-2 py-2.5 text-center font-bold print:hidden">Actions</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEntries.length === 0 && (
                      <tr>
                        <td
                          colSpan={activeBook.columns.length + (pdfViewOpen ? 2 : 3)}
                          className="border-l-[4px] border-double border-l-rose-400 px-3 py-10 text-center text-sm text-muted-foreground"
                        >
                          {t("cRegNoEntries")}
                        </td>
                      </tr>
                    )}
                    {filteredEntries.map((entry, idx) => (
                      <tr
                        key={entry.id}
                        className={`border-b border-slate-300/90 transition-colors hover:bg-teal-50/40 ${
                          idx % 2 === 1 ? "bg-[#F8F6EF] print:bg-slate-50" : "bg-[#FFFDF7] print:bg-white"
                        }`}
                      >
                        <td className="border-r border-l-[4px] border-double border-r-slate-300 border-l-rose-400 px-2 py-2 text-center font-mono font-bold text-[#1B3A6B] print:border-l print:border-l-slate-600">
                          {entry.serial}
                        </td>
                        <td className="border-r border-slate-300 px-2 py-2 text-center font-mono whitespace-nowrap">
                          {fmtINDate(entry.date)}
                        </td>
                        {activeBook.columns.map((c) => (
                          <td key={c.id} className="border-r border-slate-300 px-3 py-2 break-words text-slate-900">
                            {entry.values[c.id] || "—"}
                          </td>
                        ))}
                        {!pdfViewOpen && (
                          <td className="px-2 py-2 text-center print:hidden">
                            {canWrite ? (
                              <div className="inline-flex items-center gap-0.5">
                                <button
                                  type="button"
                                  aria-label="Edit entry"
                                  onClick={() => startEditEntry(entry)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete entry"
                                  onClick={() => handleDeleteEntry(activeBook.id, entry.id)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-destructive"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                    {Array.from({ length: blankRows }).map((_, i) => (
                      <tr
                        key={`cblank-${i}`}
                        onClick={canWrite && i === 0 && !pdfViewOpen ? startNewEntry : undefined}
                        className={`h-10 border-b border-slate-300/80 ${
                          canWrite && i === 0 && !pdfViewOpen ? "cursor-pointer bg-teal-50/35 hover:bg-teal-50/75" : "bg-[#FFFDF7]"
                        }`}
                      >
                        <td className="border-r border-l-[4px] border-double border-r-slate-300 border-l-rose-400 px-2 text-center font-mono text-[10px] text-slate-400 print:border-l print:border-l-slate-600">
                          {i === 0 && !pdfViewOpen ? nextSerial : ""}
                        </td>
                        <td className="border-r border-slate-300" />
                        <td colSpan={activeBook.columns.length + (pdfViewOpen ? 0 : 1)} className="px-3">
                          {i === 0 && !pdfViewOpen && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 print:hidden">
                              <PlusCircle className="h-3 w-3" /> Add next entry (#{nextSerial})
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  {activeBook.columns.some((c) => c.type === "number") && filteredEntries.length > 0 && (
                    <tfoot>
                      <tr className="border-t-2 border-slate-700 bg-slate-100 font-bold text-slate-900">
                        <td colSpan={2} className="border-r border-slate-300 px-2 py-2 text-right font-mono text-[11px]">
                          TOTAL
                        </td>
                        {activeBook.columns.map((c) => (
                          <td key={`tot-${c.id}`} className="border-r border-slate-300 px-3 py-2 font-mono text-[11px]">
                            {c.type === "number" ? columnSum(activeBook, c.id) : ""}
                          </td>
                        ))}
                        {!pdfViewOpen && <td className="print:hidden" />}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-slate-300 bg-[#F3EFE4] px-4 py-2 text-[11px] text-slate-600">
                <span>{t("cRegLocalNote")}</span>
                <span className="font-mono">{fmtINDate(localIsoDate())}</span>
              </div>
            </Card>

            {canWrite && !pdfViewOpen && (() => {
              const trashed = store.deletedEntries.filter((d) => d.registerId === activeBook.id);
              if (trashed.length === 0) return null;
              return (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs print:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-700">
                      Recently deleted ({trashed.length})
                    </span>
                    <button
                      type="button"
                      className="font-semibold text-teal-700 hover:underline"
                      onClick={() => setShowTrash((v) => !v)}
                    >
                      {showTrash ? t("sbHide") : t("sbRestore")}
                    </button>
                  </div>
                  {showTrash && (
                    <ul className="mt-2 divide-y divide-slate-200">
                      {trashed.map(({ entry }) => (
                        <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <span className="font-mono text-slate-700">
                            #{entry.serial} · {fmtINDate(entry.date)}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-7 bg-white text-xs"
                            onClick={() => {
                              store.restoreEntry(entry.id);
                              toast.success(`Restored entry #${entry.serial}`);
                            }}
                          >
                            {t("sbRestore")}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </main>
    );
  }

  // --- BOOK SHELF VIEW ---
  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{t("cRegTitle")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("cRegSubtitle")}</p>
        </div>
        {canWrite && (
          <Button onClick={startBlank}>
            <Plus className="mr-2 h-4 w-4" /> {t("cRegNewBtn")}
          </Button>
        )}
      </div>

      {/* Create New Custom Register Panel */}
      {canWrite && creating && (
        <Card className="border-2 border-teal-300 bg-white shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{t("cRegCreateTitle")}</CardTitle>
                <CardDescription>{t("cRegCreateDesc")}</CardDescription>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCreating(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cr-name">{t("cRegNameLbl")} <span className="text-destructive">*</span></Label>
                  <Input
                    id="cr-name"
                    placeholder={lang === "hi" ? "जैसे: एक्सपायरी बुक" : "e.g. Expiry & Return Book"}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cr-desc">{t("cRegDescLbl")}</Label>
                  <Input
                    id="cr-desc"
                    placeholder={lang === "hi" ? "छोटा नोट (वैकल्पिक)" : "Short note (optional)"}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t("cRegColsLbl")}</Label>
                <div className="flex flex-wrap gap-2">
                  {newCols.map((col, idx) => (
                    <span
                      key={`${col}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900"
                    >
                      {col}
                      <button
                        type="button"
                        aria-label={`Remove ${col}`}
                        onClick={() => setNewCols((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-teal-700 hover:text-destructive"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex max-w-md gap-2">
                  <Input
                    placeholder={lang === "hi" ? "नया कॉलम नाम लिखें…" : "Add column name…"}
                    value={colDraft}
                    onChange={(e) => setColDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCol();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={addCol}>
                    {lang === "hi" ? "जोड़ें" : "Add"}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit">{t("cRegCreateSubmit")}</Button>
                <Button type="button" variant="outline" onClick={() => setCreating(false)}>
                  {t("cancel")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Existing Custom Register Books */}
      {store.registers.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("cRegYourBooks")} ({store.registers.length})
          </h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {store.registers.map((book) => (
              <div
                key={book.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-300 border-l-[4px] border-double border-l-rose-400 bg-[#FFFDF7] p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold text-slate-900">{book.name}</p>
                    {book.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{book.description}</p>
                    )}
                  </div>
                  <Badge variant="secondary" className="shrink-0 font-mono text-[11px]">
                    {book.entries.length}
                  </Badge>
                </div>
                <p className="mt-3 text-[11px] text-slate-500">
                  {book.columns.map((c) => c.label).join(" · ")}
                </p>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-2.5">
                  <Button
                    size="sm"
                    onClick={() => {
                      setActiveId(book.id);
                      setFormOpen(false);
                      setEditingEntryId(null);
                      setConfirmDeleteId(null);
                    }}
                  >
                    <BookOpen className="mr-1.5 h-3.5 w-3.5" /> {t("cRegOpen")}
                  </Button>
                  {canWrite && (
                    <button
                      type="button"
                      aria-label={`Delete ${book.name}`}
                      onClick={() => handleDeleteBook(book)}
                      className={`rounded-md px-2 py-1 text-xs font-medium ${
                        confirmDeleteId === book.id
                          ? "bg-destructive text-white"
                          : "text-slate-400 hover:bg-red-50 hover:text-destructive"
                      }`}
                    >
                      {confirmDeleteId === book.id ? "Sure?" : <Trash2 className="h-4 w-4" />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* One-Click Ready Templates + Start Blank */}
      {canWrite && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <NotebookPen className="h-4 w-4 text-teal-700" />
            {t("cRegTemplates")}
          </h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {REGISTER_TEMPLATES.map((tpl) => {
              const st = TEMPLATE_STYLE[tpl.key] ?? TEMPLATE_STYLE.general;
              const Icon = st.icon;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md"
                >
                  <span className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${st.bg} ${st.fg}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="font-semibold text-slate-900">{lang === "hi" ? tpl.nameHi : tpl.name}</p>
                  <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">
                    {lang === "hi" ? tpl.descriptionHi : tpl.description}
                  </p>
                  <p className="mt-3 text-[11px] font-semibold text-teal-700">
                    {tpl.columns.length} {lang === "hi" ? "कॉलम · चुनें →" : "columns · Use →"}
                  </p>
                </button>
              );
            })}

            <button
              type="button"
              onClick={startBlank}
              className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 p-4 text-center transition-all hover:border-teal-400 hover:bg-teal-50/40"
            >
              <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Plus className="h-5 w-5" />
              </span>
              <p className="font-semibold text-slate-900">{lang === "hi" ? "खाली बुक बनाएँ" : "Start Blank"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {lang === "hi" ? "अपना नाम और कॉलम" : "Custom name & columns"}
              </p>
            </button>
          </div>
        </section>
      )}

      <p className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-2.5 text-xs text-muted-foreground">
        {t("cRegLocalNote")}
      </p>
    </main>
  );
}
