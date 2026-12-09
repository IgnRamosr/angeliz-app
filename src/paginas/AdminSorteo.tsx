    import { useCallback, useEffect, useRef, useState } from "react";
    import { supabase } from "../supabase/supabaseClient"; // ← la misma ruta que en SorteoNavidad

    const logo = new URL("../assets/imagenes/logo.png", import.meta.url).href; // ← el mismo logo que en SorteoNavidad

    type Estado = "participante" | "ganador" | "descartado";

    type Premio = "canastito" | "duo";

    const PREMIOS: Record<
    Premio,
    { nombre: string; campo: "compro" | "comento"; detalle: string }
    > = {
    canastito: {
        nombre: "Set canastito navideño",
        campo: "compro",
        detalle: "Compras desde $15.000",
    },
    duo: {
        nombre: "Set dúo",
        campo: "comento",
        detalle: "Comentarios en Instagram",
    },
    };

    type Participante = {
    id: string;
    nombre: string;
    instagram: string;
    estado: Estado;
    sorteado_en: string | null;
    compro: boolean;
    comento: boolean;
    premio: Premio | null;
    };

    // Animación: ~20 cambios de nombre que se van frenando (≈4 segundos)
    const PASOS = 20;
    const DELAY_INICIAL = 60;
    const FACTOR = 1.12;

    const urlInstagram = (usuario: string) =>
    `https://www.instagram.com/${usuario}/`;

    export const AdminSorteo = () => {
    const [lista, setLista] = useState<Participante[]>([]);
    const [cargando, setCargando] = useState(true);
    const [sorteando, setSorteando] = useState(false);
    const [rodando, setRodando] = useState<Participante | null>(null);
    const [confirmarDescarte, setConfirmarDescarte] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [premio, setPremio] = useState<Premio>("canastito");
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const cargar = useCallback(async () => {
        const { data, error: err } = await supabase
        .from("sorteo_participantes")
        .select("id, nombre, instagram, estado, sorteado_en, compro, comento, premio")
        .order("created_at", { ascending: true });

        if (err) {
        setError("No se pudieron cargar los participantes.");
        } else {
        setLista(data as Participante[]);
        }
        setCargando(false);
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    // Quienes siguen en juego, y de ellos los que corresponden al premio elegido
    const enJuego = lista.filter((p) => p.estado === "participante");
    const vigentes = enJuego.filter((p) => p[PREMIOS[premio].campo]);
    const ganadores = lista
        .filter((p) => p.estado === "ganador")
        .sort((a, b) => (b.sorteado_en ?? "").localeCompare(a.sorteado_en ?? ""));
    const descartados = lista.filter((p) => p.estado === "descartado");
    const ganadoresPremio = ganadores.filter((g) => g.premio === premio);
    const ultimoGanador = ganadoresPremio[0] ?? null;
    const mostrado = rodando ?? ultimoGanador;

    // Solo cosmético: el ganador real ya lo eligió la base de datos
    const animar = (pool: Participante[], final: Participante) =>
        new Promise<void>((resolve) => {
        let paso = 0;
        let delay = DELAY_INICIAL;
        const tick = () => {
            const esUltimo = paso === PASOS - 1;
            const siguiente =
            esUltimo || pool.length === 0
                ? final
                : pool[Math.floor(Math.random() * pool.length)];
            setRodando(siguiente);
            paso++;
            if (esUltimo) {
            timer.current = window.setTimeout(resolve, 700);
            return;
            }
            delay *= FACTOR;
            timer.current = window.setTimeout(tick, delay);
        };
        tick();
        });

    const sortear = async () => {
        if (sorteando || vigentes.length === 0) return;
        setError(null);
        setConfirmarDescarte(false);
        setSorteando(true);

        const { data, error: err } = await supabase.rpc("sortear_ganador", {
        p_premio: premio,
        });

        if (err || !data || (data as Participante[]).length === 0) {
        setSorteando(false);
        setError(
            err?.code === "P0002"
            ? "No quedan participantes para este premio."
            : "No se pudo sortear. Revisa que tu sesión sea de administrador.",
        );
        return;
        }

        const ganador = (data as Participante[])[0];
        await animar(vigentes, ganador);
        await cargar();
        setRodando(null);
        setSorteando(false);
    };

    const descartar = async (id: string) => {
        const { error: err } = await supabase.rpc("sorteo_descartar", { p_id: id });
        setConfirmarDescarte(false);
        if (err) {
        setError("No se pudo descartar.");
        return;
        }
        await cargar();
    };

    return (
        <div className="relative min-h-screen w-full bg-[#fffaf3] font-['Quicksand',sans-serif] text-[#3b1a1f]">
        {/* Guirnalda */}
        <svg
            width="100%"
            height="36"
            aria-hidden="true"
            className="absolute left-0 top-0"
        >
            <defs>
            <pattern
                id="guirnalda-admin-sorteo"
                width="80"
                height="36"
                patternUnits="userSpaceOnUse"
            >
                <path
                d="M0 6Q40 30 80 6"
                fill="none"
                stroke="#1f4a38"
                strokeWidth="2"
                />
                <circle cx="20" cy="17" r="5" fill="#b0305e" />
                <circle cx="40" cy="20" r="5" fill="#e3c06f" />
                <circle cx="60" cy="17" r="5" fill="#2f7a56" />
            </pattern>
            </defs>
            <rect width="100%" height="36" fill="url(#guirnalda-admin-sorteo)" />
        </svg>

        <main className="mx-auto flex max-w-3xl flex-col items-center px-6 pb-16 pt-20">
            <img src={logo} alt="Angeliz" className="w-[220px]" />
            <h1 className="mt-6 text-[32px] font-bold text-[#b0305e]">
            Sorteo navideño 🎄
            </h1>
            <p className="mt-1 text-[16px] font-medium text-[#1f4a38]">
            {cargando
                ? "Cargando participantes…"
                : `${vigentes.length} participante${vigentes.length === 1 ? "" : "s"} en juego para este premio`}
            </p>

            {/* Selector de premio */}
            <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            {(Object.keys(PREMIOS) as Premio[]).map((k) => {
                const activo = premio === k;
                const cantidad = enJuego.filter((p) => p[PREMIOS[k].campo]).length;
                return (
                <button
                    key={k}
                    onClick={() => {
                    setPremio(k);
                    setConfirmarDescarte(false);
                    setError(null);
                    }}
                    disabled={sorteando}
                    className={`rounded-2xl border px-4 py-3 text-left transition disabled:opacity-60 ${
                    activo
                        ? "border-[#1f4a38] bg-[#1f4a38] text-[#fffaf3]"
                        : "border-[#c9a742] bg-white/70 text-[#3b1a1f] hover:bg-[#FDDEE8]"
                    }`}
                >
                    <span className="block text-[16px] font-bold">
                    {PREMIOS[k].nombre}
                    </span>
                    <span className="block text-[13px] opacity-80">
                    {PREMIOS[k].detalle} · {cantidad} en juego
                    </span>
                </button>
                );
            })}
            </div>

            {/* Escenario */}
            <div className="mt-6 flex min-h-[280px] w-full flex-col items-center justify-center rounded-3xl border border-[#c9a742] bg-[#FDDEE8] p-8 text-center shadow-lg">
            {mostrado ? (
                <>
                <p className="text-[16px] font-bold uppercase tracking-widest text-[#1f4a38]">
                    {sorteando
                    ? `Sorteando ${PREMIOS[premio].nombre}…`
                    : `🎁 ¡Ganador/a! ${PREMIOS[premio].nombre}`}
                </p>
                <p
                    className={`mt-4 break-words text-[44px] font-bold leading-tight text-[#b0305e] transition-opacity ${
                    sorteando ? "opacity-70" : "opacity-100"
                    }`}
                >
                    {mostrado.nombre}
                </p>
                <a
                    href={urlInstagram(mostrado.instagram)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-2 break-all text-[26px] font-bold text-[#1f4a38] underline decoration-[#c9a742] underline-offset-4 hover:text-[#b0305e] ${
                    sorteando ? "pointer-events-none" : ""
                    }`}
                >
                    @{mostrado.instagram}
                </a>

                {!sorteando && (
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    {!confirmarDescarte ? (
                        <button
                        onClick={() => setConfirmarDescarte(true)}
                        className="rounded-full border border-[#b0305e] px-5 py-2 text-[14px] font-bold text-[#b0305e] hover:bg-[#b0305e]/10"
                        >
                        Descartar
                        </button>
                    ) : (
                        <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-[#b0305e]">
                            ¿Descartar a {mostrado.nombre}?
                        </span>
                        <button
                            onClick={() => descartar(mostrado.id)}
                            className="rounded-full bg-[#b0305e] px-4 py-2 text-[14px] font-bold text-[#fffaf3]"
                        >
                            Sí, descartar
                        </button>
                        <button
                            onClick={() => setConfirmarDescarte(false)}
                            className="rounded-full px-3 py-2 text-[14px] font-bold text-[#3b1a1f]"
                        >
                            Cancelar
                        </button>
                        </div>
                    )}
                    </div>
                )}
                </>
            ) : (
                <p className="text-[24px] font-bold text-[#1f4a38]">
                {cargando ? "…" : "¿Quién se llevará el premio? 🎁"}
                </p>
            )}
            </div>

            <button
            onClick={sortear}
            disabled={sorteando || cargando || vigentes.length === 0}
            className="mt-8 h-14 rounded-full bg-[#1f4a38] px-12 text-[20px] font-bold text-[#fffaf3] transition hover:brightness-110 disabled:opacity-50"
            >
            {vigentes.length === 0 && !cargando
                ? "Sin participantes"
                : ganadoresPremio.length > 0
                ? "Sortear otro"
                : "¡Sortear!"}
            </button>

            {error && (
            <p
                role="alert"
                className="mt-4 rounded-2xl bg-[#FDDEE8] px-4 py-2 text-center text-[14px] font-bold text-[#b0305e]"
            >
                {error}
            </p>
            )}

            {/* Resultados */}
            {(ganadores.length > 0 || descartados.length > 0) && (
            <section className="mt-12 w-full">
                <h2 className="mb-3 text-[18px] font-bold text-[#1f4a38]">
                Resultados
                </h2>
                <ul className="space-y-2">
                {ganadores.map((g) => (
                    <li
                    key={g.id}
                    className="rounded-2xl border border-[#c9a742] bg-white/70 px-4 py-2 text-[15px]"
                    >
                    🎁 <strong>{g.nombre}</strong> ·{" "}
                    <a
                        href={urlInstagram(g.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-[#b0305e] underline"
                    >
                        @{g.instagram}
                    </a>
                    {g.premio && (
                        <span className="text-[#3b1a1f]/60">
                        {" "}
                        · {PREMIOS[g.premio].nombre}
                        </span>
                    )}
                    </li>
                ))}
                {descartados.map((d) => (
                    <li
                    key={d.id}
                    className="rounded-2xl px-4 py-2 text-[14px] text-[#3b1a1f]/50 line-through"
                    >
                    {d.nombre} · @{d.instagram}
                    </li>
                ))}
                </ul>
            </section>
            )}
        </main>
        </div>
    );
    };