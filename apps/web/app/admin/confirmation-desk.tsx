"use client";
import { useState, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeShippingPhone } from "@imad-store/shared";
import {
  ArrowUpRight,
  Phone,
  MessageCircle,
  PhoneCall,
  CalendarClock,
  UserRound,
  X,
  RefreshCw,
  Check,
  History,
  Clock3,
} from "lucide-react";
import api from "@/lib/api";
import { useAdminPermission } from "./admin-access";
import { useAdminLocale } from "./admin-locale";
import { money } from "./admin-utils";
import "./confirmation-desk.css";

const queues = { READY: "À contacter", LATER: "Planifiés", INVALID: "À vérifier" };
const labels = {
  NEW: "À contacter",
  NO_ANSWER: "Ne répond pas",
  CALLBACK: "À rappeler",
  WRONG_NUMBER: "Numéro incorrect",
};
type Queue = keyof typeof queues;
type Outcome = keyof typeof labels;
type Snapshot = {
  revision: number;
  outcome: Outcome;
  remindAt: string | null;
  assigneeName: string | null;
};
type Row = Snapshot & {
  id: string;
  customerPhone: string | null;
  customerName: string | null;
  city: string | null;
  totalAmount: number;
  createdAt: string;
};
type List = {
  rows: Row[];
  counts: Record<Queue, number>;
  page: number;
  pages: number;
  now: string;
};
type Details = {
  pending: boolean;
  history: (Snapshot & {
    assigneeId: string | null;
    actorName: string;
    createdAt: string;
    note: string;
  })[];
  team: { id: string; name: string }[];
  me: string;
};

function stamp(value: string, locale: string) {
  return new Date(value).toLocaleString(locale === "ar" ? "ar-MA" : "fr-MA", {
    timeZone: "Africa/Casablanca",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}
function localInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function ConfirmationDesk({ onOrder }: { onOrder: (id: string) => void }) {
  const { t, locale } = useAdminLocale();
  const [queue, setQueue] = useState<Queue>("READY"),
    [mine, setMine] = useState(false),
    [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Row | null>(null);
  const [receipt, setReceipt] = useState("");
  const edit = useAdminPermission("orders.write");
  const list = useQuery({
    queryKey: ["confirmation-list", queue, mine, page],
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchInterval: 30000,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: List }>("/orders/worklist", {
        signal,
        params: { queue, page, mine: mine ? 1 : 0 },
      });
      if (!data.data?.counts || !Array.isArray(data.data.rows)) throw Error("worklist");
      return data.data;
    },
  });
  const client = useQueryClient();
  useEffect(() => {
    const refresh = () => {
      void client.invalidateQueries({ queryKey: ["confirmation-list"] });
    };
    window.addEventListener("imad:sync", refresh);
    return () => window.removeEventListener("imad:sync", refresh);
  }, [client]);
  const value = list.data;
  return (
    <section className="desk" aria-label={t("Confirmations et relances")}>
      <header className="desk-head">
        <div>
          <h2>{t("Confirmations et relances")}</h2>
          <p>{t("Rappels échus en premier · heure du Maroc")}</p>
        </div>
        <div className="desk-modes">
          <button
            className="desk-btn"
            aria-pressed={mine}
            onClick={() => {
              setMine(!mine);
              setPage(1);
            }}
          >
            <UserRound size={16} />
            {t("Mes dossiers")}
          </button>
          <button
            className="desk-btn"
            aria-label={t("Actualiser les relances")}
            onClick={() => list.refetch()}
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </header>
      <div className="desk-tabs">
        {(Object.keys(queues) as Queue[]).map((key) => (
          <button
            key={key}
            aria-pressed={key === queue}
            onClick={() => {
              setQueue(key);
              setPage(1);
              setReceipt("");
            }}
          >
            {t(queues[key])}
            <b>{value?.counts[key] ?? "—"}</b>
          </button>
        ))}
      </div>
      {receipt && (
        <p className="desk-saved" role="status">
          <Check size={16} />
          {receipt}
        </p>
      )}
      {list.isError ? (
        <p role="alert" className="desk-state">
          {t("Liste indisponible. Actualisez les relances.")}
        </p>
      ) : !value ? (
        <p className="desk-state" role="status">
          {t("Chargement…")}
        </p>
      ) : !value.rows.length ? (
        <p className="desk-state">
          {t(
            mine
              ? "Aucun dossier attribué à votre nom dans cette liste."
              : "Aucune commande dans cette liste.",
          )}
        </p>
      ) : (
        value.rows.map((row) => {
          const phone = normalizeShippingPhone(
            (row.customerPhone || "").trim().replace(/^(?:00)?212/, "+212"),
          );
          const callable = phone && row.outcome !== "WRONG_NUMBER";
          const ref = "#" + row.id.slice(-8).toUpperCase(),
            due = queue === "READY" && !!row.remindAt;
          return (
            <article key={row.id} className="desk-row">
              <div className="desk-person">
                <button onClick={() => onOrder(row.id)}>
                  <bdi>{row.customerName || t("Client invité")}</bdi>
                  <ArrowUpRight size={14} />
                </button>
                <p>
                  <bdi>{ref}</bdi> · <bdi>{row.city || t("Ville non renseignée")}</bdi> ·{" "}
                  <bdi>{money(row.totalAmount)}</bdi>
                </p>
              </div>
              <div className="desk-timing">
                <strong data-kind={due ? "due" : row.outcome}>
                  {row.remindAt ? <CalendarClock size={14} /> : <Clock3 size={14} />}
                  {t(due ? "Rappel échu" : labels[row.outcome])}
                </strong>
                <p>
                  <time dateTime={row.remindAt || row.createdAt}>
                    {stamp(row.remindAt || row.createdAt, locale)}
                  </time>
                </p>
              </div>
              <span className="desk-owner">
                <UserRound size={14} />
                <bdi>{row.assigneeName || t("Non attribué")}</bdi>
              </span>
              <div className="desk-actions">
                {callable ? (
                  <>
                    <a
                      className="desk-btn"
                      aria-label={t("Appeler") + " " + ref}
                      href={"tel:" + phone}
                    >
                      <Phone size={16} />
                      <span>{t("Appeler")}</span>
                    </a>
                    <a
                      className="desk-btn desk-wa"
                      aria-label={"WhatsApp " + ref}
                      href={"https://wa.me/" + phone.slice(1)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle size={18} />
                      <span>WhatsApp</span>
                    </a>
                  </>
                ) : (
                  <span className="desk-warning">{t("Vérifier le numéro")}</span>
                )}
                <button
                  className="desk-btn desk-primary"
                  onClick={() => {
                    setReceipt("");
                    setSelected(row);
                  }}
                >
                  {t(edit ? "Suivi" : "Historique")}
                  <ArrowUpRight size={15} />
                </button>
              </div>
            </article>
          );
        })
      )}
      {value && value.pages > 1 && (
        <div className="desk-pages">
          <button
            className="desk-btn"
            disabled={value.page <= 1}
            onClick={() => setPage(value.page - 1)}
          >
            {t("Précédent")}
          </button>
          <bdi>
            {value.page} / {value.pages}
          </bdi>
          <button
            className="desk-btn"
            disabled={value.page >= value.pages}
            onClick={() => setPage(value.page + 1)}
          >
            {t("Suivant")}
          </button>
        </div>
      )}
      {selected && (
        <ContactDialog
          key={selected.id}
          row={selected}
          close={() => setSelected(null)}
          saved={() => {
            setReceipt(t("Suivi enregistré") + " · #" + selected.id.slice(-8).toUpperCase());
            setSelected(null);
          }}
          onOrder={() => {
            setSelected(null);
            onOrder(selected.id);
          }}
        />
      )}
    </section>
  );
}

function ContactDialog({
  row,
  close,
  saved,
  onOrder,
}: {
  row: Row;
  close: () => void;
  saved: () => void;
  onOrder: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useAdminLocale();
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog className="desk-dialog" ref={ref} aria-labelledby="desk-name" onCancel={close}>
      <header className="desk-head">
        <div>
          <h2 id="desk-name">
            <bdi>{row.customerName || t("Client invité")}</bdi>
          </h2>
          <p>
            <bdi>#{row.id.slice(-8).toUpperCase()}</bdi> · <bdi>{row.customerPhone}</bdi> ·{" "}
            <bdi>{money(row.totalAmount)}</bdi>
          </p>
        </div>
        <button className="desk-btn" aria-label={t("Fermer")} onClick={close}>
          <X size={18} />
        </button>
      </header>
      <button className="desk-open" onClick={onOrder}>
        {t("Ouvrir la commande")}
        <ArrowUpRight size={16} />
      </button>
      <FollowUp id={row.id} saved={saved} />
    </dialog>
  );
}

export function ContactSection({ id, status }: { id: string; status: string }) {
  const [open, setOpen] = useState(false);
  const { t } = useAdminLocale();
  return (
    <div className="desk-inline">
      <button className="desk-open" aria-expanded={open} onClick={() => setOpen(!open)}>
        <PhoneCall size={16} />
        {t("Suivi des appels et relances")}
      </button>
      {open && <FollowUp id={id} key={id + status} />}
    </div>
  );
}

function FollowUp({ id, saved }: { id: string; saved?: () => void }) {
  const { t } = useAdminLocale();
  const [success, setSuccess] = useState(false);
  const query = useQuery({
    queryKey: ["follow-up", id],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<{ data: Details }>("/orders/" + id + "/follow-up", { signal });
      if (!Array.isArray(data.data?.history)) throw Error("follow-up");
      return data.data;
    },
  });
  if (query.isError)
    return (
      <button className="desk-btn" onClick={() => query.refetch()}>
        {t("Suivi indisponible. Réessayer")}
      </button>
    );
  if (!query.data) return <p role="status">{t("Chargement…")}</p>;
  return (
    <>
      {success && (
        <p role="status" className="desk-saved">
          {t("Suivi enregistré")}
        </p>
      )}
      <ContactEditor
        key={query.dataUpdatedAt}
        id={id}
        data={query.data}
        reload={() => {
          setSuccess(false);
          query.refetch();
        }}
        saved={() => {
          if (saved) saved();
          else {
            setSuccess(true);
            query.refetch();
          }
        }}
      />
    </>
  );
}

function ContactEditor({
  id,
  data,
  saved,
  reload,
}: {
  id: string;
  data: Details;
  saved: () => void;
  reload: () => void;
}) {
  const { t, locale } = useAdminLocale(),
    latest = data.history[0];
  const [outcome, setOutcome] = useState<Outcome>(latest?.outcome || "NEW");
  const [assigned, setAssigned] = useState(latest?.assigneeId || "");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const [when, setWhen] = useState(() =>
    latest?.remindAt && Date.parse(latest.remindAt) > now
      ? localInput(new Date(latest.remindAt))
      : "",
  );
  const [note, setNote] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false),
    client = useQueryClient();
  const allow = useAdminPermission("orders.write") && data.pending;
  const schedule = outcome === "CALLBACK" || outcome === "NO_ANSWER";
  const date = schedule && when ? new Date(when) : null;
  const valid =
    !date || (Number.isFinite(date.getTime()) && localInput(date) === when && date.getTime() > now);
  const ownerValid = !assigned || data.team.some((m) => m.id === assigned);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!allow || lock.current || !valid || !ownerValid || (!date && outcome === "CALLBACK"))
      return;
    setBusy(true);
    lock.current = true;
    setError("");
    try {
      const revision = latest?.revision || 0;
      const response = await api.post("/orders/" + id + "/follow-up", {
        revision,
        outcome,
        assigneeId: assigned || null,
        note: note.trim(),
        remindAt: date?.toISOString() || null,
      });
      if (response.data?.data?.revision !== revision + 1) throw Error("unverified");
      await client.invalidateQueries({ queryKey: ["confirmation-list"] });
      saved();
    } catch {
      setError("Enregistrement non confirmé. Relisez le suivi avant de réessayer.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <div className="desk-editor">
      {allow && (
        <form onSubmit={submit}>
          <fieldset disabled={busy || !!error}>
            <legend>{t("Résultat du contact")}</legend>
            <div className="desk-options">
              {(Object.keys(labels) as Outcome[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={outcome === k}
                  onClick={() => setOutcome(k)}
                >
                  {t(labels[k])}
                </button>
              ))}
            </div>
            {schedule && (
              <div className="desk-date">
                <label>
                  {t(
                    outcome === "CALLBACK"
                      ? "Rappel · heure de votre appareil"
                      : "Rappel facultatif · heure de votre appareil",
                  )}
                  <input
                    type="datetime-local"
                    value={when}
                    required={outcome === "CALLBACK"}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                </label>
                <div className="desk-times">
                  {[30, 60, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="desk-btn"
                      onClick={() => setWhen(localInput(new Date(Date.now() + m * 60000)))}
                    >
                      + {m === 30 ? "30 min" : m / 60 + " h"}
                    </button>
                  ))}
                </div>
                {!valid ? (
                  <p role="alert">{t("Choisissez une date future.")}</p>
                ) : (
                  date && (
                    <p>
                      {t("Heure du Maroc")} · {stamp(date.toISOString(), locale)}
                    </p>
                  )
                )}
              </div>
            )}
            <label>
              {t("Responsable")}
              <select value={assigned} onChange={(e) => setAssigned(e.target.value)}>
                <option value="">{t("Non attribué")}</option>
                {!ownerValid && (
                  <option disabled value={assigned}>
                    {t("Compte indisponible")}
                  </option>
                )}
                {data.team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.id === data.me ? " · " + t("Moi") : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Note interne")}
              <textarea
                maxLength={500}
                rows={2}
                placeholder={t("Ex. Disponible après 17 h")}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            <button
              type="submit"
              className="desk-btn desk-primary"
              disabled={!valid || !ownerValid || (!date && outcome === "CALLBACK")}
            >
              {busy ? t("En cours…") : t("Enregistrer le suivi")}
            </button>
            <p>{t("Aucun message envoyé. La commande reste à confirmer.")}</p>
          </fieldset>
          {error && (
            <div role="alert">
              {t(error)}{" "}
              <button className="desk-btn" type="button" onClick={reload}>
                {t("Relire le suivi")}
              </button>
            </div>
          )}
        </form>
      )}
      {!data.pending && <p>{t("Commande traitée · suivi clôturé")}</p>}
      <h3>
        <History size={16} />
        {t("Historique des contacts")} ({data.history.length})
      </h3>
      {data.history.map((entry) => (
        <article key={entry.revision}>
          <strong>{t(labels[entry.outcome])}</strong> · <bdi>{entry.actorName}</bdi> ·{" "}
          {stamp(entry.createdAt, locale)}
          <p>
            {entry.assigneeName || t("Non attribué")}
            {entry.remindAt && " · " + t("Rappel") + " " + stamp(entry.remindAt, locale)}
          </p>
          {entry.note && <div dir="auto">{entry.note}</div>}
        </article>
      ))}
    </div>
  );
}
