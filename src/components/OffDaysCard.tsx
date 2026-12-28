import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@/lib/serverFn";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveOffDays } from "@/lib/punch.functions";
import { closedDaysOf, holidaysOf, type Holiday } from "@/lib/domain";
import { ownerDataQueryOptions } from "@/lib/queries";
import { Badge, Button, Card, Input } from "@/components/ui";

const WEEK = [{ d: 1, l: "Mon" }, { d: 2, l: "Tue" }, { d: 3, l: "Wed" }, { d: 4, l: "Thu" }, { d: 5, l: "Fri" }, { d: 6, l: "Sat" }, { d: 0, l: "Sun" }];

// Optional. By default every day is a working day and staff are paid only for days they punch.
export function OffDaysCard() {
  const { data } = useSuspenseQuery(ownerDataQueryOptions);
  const queryClient = useQueryClient();
  const saveFn = useServerFn(saveOffDays);
  const [closed, setClosed] = useState<number[]>(closedDaysOf(data.business));
  const [holidays, setHolidays] = useState<Holiday[]>(holidaysOf(data.business));
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [paid, setPaid] = useState(false);
  const [saving, setSaving] = useState(false);

  function addHoliday() {
    if (!date || !name.trim()) { toast.error("Choose a date and enter a name"); return; }
    if (holidays.some((h) => h.date === date)) { toast.error("That date is already in the list"); return; }
    setHolidays([...holidays, { date, name: name.trim(), paid }].sort((a, b) => a.date.localeCompare(b.date)));
    setDate(""); setName(""); setPaid(false);
  }
  async function save() {
    setSaving(true);
    try { await saveFn({ data: { closedDays: closed, holidays } }); await queryClient.invalidateQueries({ queryKey: ["owner-data"] }); toast.success("Days off and holidays saved"); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save"); } finally { setSaving(false); }
  }

  return <Card className="flex flex-col gap-4">
    <div className="flex items-start gap-3"><div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary-container"><CalendarOff className="size-5" /></div>
      <div><h2 className="headline text-xl">Days off & holidays</h2><p className="text-sm text-muted-foreground">Optional. By default every day is a working day and staff are paid only for the days they punch. Add days off only if your business closes on some days.</p></div></div>
    <div><p className="label mb-2 text-muted-foreground">Closed every week on</p>
      <div className="flex flex-wrap gap-2">{WEEK.map(({ d, l }) => <button key={d} type="button" aria-pressed={closed.includes(d)} onClick={() => setClosed(closed.includes(d) ? closed.filter((x) => x !== d) : [...closed, d])} className={`min-h-10 rounded-full px-4 text-sm font-bold ${closed.includes(d) ? "brand-gradient" : "surface-row"}`}>{l}</button>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">Closed days are not counted as Absent. Staff who work on a closed day are still paid for it.</p></div>
    <div className="flex flex-col gap-3"><p className="label text-muted-foreground">Holidays (Poya, Avurudu, special closures)</p>
      <div className="grid gap-2 sm:grid-cols-[auto_1fr_auto]"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Holiday date" /><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, e.g. Poya" aria-label="Holiday name" /><Button type="button" variant="secondary" icon={Plus} onClick={addHoliday}>Add</Button></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-4" />Paid holiday: staff get 1 day's wage even if they do not punch</label>
      {holidays.length ? <div className="flex flex-col gap-2">{holidays.map((h) => <div key={h.date} className="surface-row flex min-w-0 items-center gap-3 p-3 text-sm"><span className="min-w-0 flex-1 truncate"><strong>{h.date}</strong> • {h.name}</span><Badge tone={h.paid ? "success" : "neutral"} className="shrink-0">{h.paid ? "Paid" : "Unpaid"}</Badge><button type="button" aria-label={`Remove ${h.name}`} onClick={() => setHolidays(holidays.filter((x) => x.date !== h.date))} className="shrink-0 text-muted-foreground hover:text-danger"><Trash2 className="size-4" /></button></div>)}</div> : <p className="text-sm text-muted-foreground">No holidays added.</p>}
    </div>
    <Button type="button" loading={saving} onClick={() => void save()}>Save days off & holidays</Button>
  </Card>;
}
