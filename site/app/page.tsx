"use client";

import { Check, CookingPot, TimerReset, X } from "lucide-react";
import { Recipe, recipes } from "./recipe";
import { FormEvent, useEffect, useId, useState } from "react";

export default function Home() {
  const [select, setSelect] = useState<string | null>(null);
  const [prenom, setPrenom] = useState("");
  const [reserved, setReserved] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = recipes.find((r) => r.date === select) ?? null;
  const close = () => setSelect(null);

  // Changer de plat efface l'erreur du plat précédent
  const open = (date: string) => {
    setError(null);
    setSelect(date);
  };

  useEffect(() => {
    if (!select) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelect(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [select]);

  // Envoie la réservation à l'API : /api/resa est transmis à POST /resa
  // par le proxy déclaré dans next.config.ts
  const reserve = async (recipe: Recipe) => {
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/resa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: recipe.date, nom: prenom.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? `Erreur ${res.status}`);
      }
      setReserved((list) => [...list, recipe.date]);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "La réservation n’a pas marché",
      );
    } finally {
      setSending(false);
    }
  };

  const panel = selected && (
    <ReservationPanel
      recipe={selected}
      prenom={prenom}
      onPrenomChange={setPrenom}
      done={reserved.includes(selected.date)}
      sending={sending}
      error={error}
      onSubmit={() => reserve(selected)}
      onClose={close}
    />
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10 font-sans">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-braise-vive to-braise text-white shadow-md">
            <CookingPot size={20} />
          </div>
        </div>
        <p className="flex items-center gap-1.5 rounded-full bg-[#fde7c2] px-3 py-1.5 text-xs font-bold text-ocre">
          <TimerReset size={14} />
          Réponds avant lundi 17 h
        </p>
      </header>

      <section className="mt-8">
        <h1 className="font-titre text-5xl leading-none sm:text-6xl">
          Les plats de la semaine
        </h1>

        <div className="mt-8 lg:grid lg:grid-cols-[1fr_320px] lg:items-start lg:gap-6">
          <ul className="grid gap-5 sm:grid-cols-2">
            {recipes.map((recipe) => {
              const isSelected = recipe.date === select;
              return (
                <li
                  key={recipe.date}
                  className={`flex flex-col overflow-hidden rounded-3xl bg-creme shadow-[0_6px_20px_rgba(58,33,23,0.08)] ring-2 transition ${
                    isSelected ? "ring-braise" : "ring-transparent"
                  }`}
                >
                  <div className="relative h-52 bg-linear-to-br from-[#fde2c4] to-[#f8d3cf]">
                    <img
                      src={recipe.image}
                      alt={recipe.name}
                      className="absolute inset-0 size-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-encre px-2.5 py-1 text-xs font-bold text-white">
                      {recipe.jour}
                    </span>
                  </div>

                  {/* Texte */}
                  <div className="flex flex-1 flex-col p-4">
                    <h2 className="font-titre text-xl leading-tight">
                      {recipe.name}
                    </h2>
                    <p className="mt-2 text-sm text-encre/70">
                      {recipe.description}
                    </p>
                    <p className="mt-auto pt-4 text-sm font-extrabold tabular-nums">
                      {recipe.prix} €
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => open(recipe.date)}
                        className="rounded-full bg-braise px-3 py-2.5 text-sm font-bold text-white transition hover:bg-braise/90"
                      >
                        {recipe.cta[0]}
                      </button>
                      <button
                        type="button"
                        onClick={() => isSelected && close()}
                        className="rounded-full bg-braise-pale/70 px-3 py-2.5 text-sm font-bold text-encre transition hover:bg-braise-pale"
                      >
                        {recipe.cta[1]}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Ordinateur : encadré à droite, qui suit le défilement (caché sur mobile) */}
          <aside className="sticky top-6 hidden rounded-3xl bg-creme p-5 shadow-[0_10px_30px_rgba(58,33,23,0.1)] lg:block">
            {panel ?? (
              <p className="py-6 text-center text-sm text-encre/60">
                Clique sur <span className="font-bold text-braise">Chaud !</span>{" "}
                pour réserver un plat.
              </p>
            )}
          </aside>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fermer"
            onClick={close}
            className="absolute inset-0 animate-fade-in bg-encre/40"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Réserver ${selected.name}`}
            className="absolute inset-x-0 bottom-0 flex h-[60vh] animate-slide-up flex-col rounded-t-3xl bg-creme px-5 pb-6 pt-3 shadow-[0_-10px_30px_rgba(58,33,23,0.15)]"
          >
            <div className="relative mb-3 flex justify-center">
              <span className="h-1.5 w-10 rounded-full bg-encre/15" />
              <button
                type="button"
                aria-label="Fermer"
                onClick={close}
                className="absolute -top-1 right-0 rounded-full p-1.5 text-encre/60 hover:bg-encre/5"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{panel}</div>
          </div>
        </div>
      )}
    </main>
  );
}

type PanelProps = {
  recipe: Recipe;
  prenom: string;
  onPrenomChange: (value: string) => void;
  done: boolean;
  sending: boolean;
  error: string | null;
  onSubmit: () => void;
  onClose: () => void;
};

function ReservationPanel({
  recipe,
  prenom,
  onPrenomChange,
  done,
  sending,
  error,
  onSubmit,
  onClose,
}: PanelProps) {
  const inputId = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault(); 
    if (prenom.trim() && !sending) onSubmit();
  };

  if (done) {
    return (
      <Confirmation recipe={recipe} prenom={prenom} onClose={onClose} />
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col">
      <p className="text-xs font-bold text-ocre">
        Ta réservation · {recipe.jour}
      </p>
      <h3 className="mt-1 font-titre text-2xl leading-tight">{recipe.name}</h3>

      <label htmlFor={inputId} className="mt-6 text-sm font-bold">
        Ton prénom
      </label>
      <input
        id={inputId}
        value={prenom}
        onChange={(e) => onPrenomChange(e.target.value)}
        placeholder="Franck"
        autoComplete="given-name"
        required
        className="mt-2 rounded-2xl border border-encre/10 bg-fond px-4 py-3 outline-none transition focus:border-braise"
      />

      <button
          type="submit"
          disabled={sending}
          className="mt-6 rounded-full bg-linear-to-br from-braise-vive to-braise px-4 py-3.5 font-bold text-white shadow-[0_10px_24px_rgba(194,72,27,0.3)] transition hover:brightness-105 disabled:opacity-60"
        >
          {sending ? "Envoi…" : `Je suis chaud ! · ${recipe.prix} €`}
        </button>

      {error && (
        <p role="alert" className="mt-3 text-center text-sm text-braise">
          {error}
        </p>
      )}
    </form>
  );
}

type ConfirmationProps = {
  recipe: Recipe;
  prenom: string;
  onClose: () => void;
};

function Confirmation({ recipe, prenom, onClose }: ConfirmationProps) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="mt-2 flex size-16 items-center justify-center rounded-full bg-braise text-white shadow-[0_10px_24px_rgba(194,72,27,0.3)]">
        <Check size={30} strokeWidth={3} />
      </div>

      <h3 className="mt-4 font-titre text-3xl leading-tight">
        C’est noté, {prenom.trim()} !
      </h3>
      <p className="mt-2 text-sm text-encre/70">
        Ta part est réservée. Envoie un message à Guillaume sur Teams, dans
        votre groupe <span className="font-bold text-encre">{"<40ans"}</span>,
        <span role="img" aria-label="emoji qui rigole">
          😂
        </span>
      </p>

      {/* Récapitulatif */}
      <div className="mt-5 w-full rounded-2xl bg-fond/70 p-3 text-left">
        <div className="flex items-center gap-3">
          <img
            src={recipe.image}
            alt=""
            className="size-12 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-ocre">{recipe.jour}</p>
            <p className="truncate font-titre text-lg leading-tight">
              {recipe.name}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t border-encre/10 pt-3 text-sm">
          <span className="text-encre/70">Total</span>
          <span className="text-xl font-extrabold tabular-nums text-braise">
            {recipe.prix} €
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-5 text-sm font-bold text-braise hover:underline"
      >
        Voir les autres plats
      </button>
    </div>
  );
}
