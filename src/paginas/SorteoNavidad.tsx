    import { useState } from "react";
    import type { FormEvent } from "react";
    import { supabase } from "../supabase/supabaseClient"; // ← ajusta a tu ruta real

    const background = new URL("../assets/imagenes/bg5.jpg", import.meta.url).href;
    const logo = new URL("../assets/imagenes/logo.png", import.meta.url).href; // ← ajusta a tu logo

    // Datos del sorteo
    const PREMIO_CANASTITO = "Set canastito navideño";
    const PREMIO_DUO = "Set dúo";
    const MONTO_MINIMO = "$15.000";
    const FECHA_CIERRE = "20 de diciembre";
    const FECHA_SORTEO = "21 de diciembre";

    const NIEVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cg fill='none' stroke='%23b8923a' stroke-width='1.2' stroke-linecap='round' opacity='.35'%3E%3Cpath transform='translate(26 30)' d='M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5'/%3E%3Cpath transform='translate(118 52) scale(.7)' d='M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5'/%3E%3Cpath transform='translate(70 118) scale(1.2)' d='M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5'/%3E%3Cpath transform='translate(138 140) scale(.6)' d='M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5'/%3E%3C/g%3E%3Cg fill='%23b8923a' opacity='.3'%3E%3Ccircle cx='92' cy='22' r='1.6'/%3E%3Ccircle cx='20' cy='96' r='1.3'/%3E%3Ccircle cx='150' cy='98' r='1.5'/%3E%3C/g%3E%3C/svg%3E")`;

    const normalizarCorreo = (v: string) => v.trim().toLowerCase();

    const normalizarInstagram = (v: string) =>
    v
        .trim()
        .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
        .replace(/[/?].*$/, "")
        .replace(/^@+/, "")
        .toLowerCase();

    const inputClase =
    "w-full h-11 rounded-full border border-[#c9a742] bg-[#FDDEE8] px-[18px] text-[15px] text-[#3b1a1f] placeholder:text-[#3b1a1f]/50 focus:outline-none focus:ring-2 focus:ring-[#1f4a38]/40";
    const labelClase = "block mb-2 text-[18px] font-bold text-[#1f4a38]";

    export const SorteoNavidad = () => {
    const [nombre, setNombre] = useState("");
    const [correo, setCorreo] = useState("");
    const [instagram, setInstagram] = useState("");
    const [acepta, setAcepta] = useState(false);
    const [aceptaPromos, setAceptaPromos] = useState(false);
    const [web, setWeb] = useState(""); // honeypot: las personas no lo ven ni lo llenan
    const [enviando, setEnviando] = useState(false);
    const [enviado, setEnviado] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const enviar = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (web) {
        // bot: simulamos éxito y no guardamos nada
        setEnviado(true);
        return;
        }

        const n = nombre.trim();
        const c = normalizarCorreo(correo);
        const ig = normalizarInstagram(instagram);

        if (n.length < 2) {
        setError("Escribe tu nombre.");
        return;
        }
        if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(c)) {
        setError("Revisa tu correo, por ejemplo nombre@correo.com.");
        return;
        }
        if (!/^[a-z0-9._]{1,30}$/.test(ig)) {
        setError(
            "Revisa tu usuario de Instagram, solo letras, números, puntos y guion bajo.",
        );
        return;
        }
        if (!acepta) {
        setError("Debes aceptar las bases para participar.");
        return;
        }

        setEnviando(true);
        const { error: err } = await supabase.from("sorteo_participantes").insert({
        nombre: n,
        correo: c,
        instagram: ig,
        acepta_bases: acepta,
        acepta_promociones: aceptaPromos,
        });
        setEnviando(false);

        if (err) {
        if (err.code === "23505") {
            setError(
            err.details?.includes("correo")
                ? "Este correo ya está participando 🎄"
                : "Este Instagram ya está participando 🎄",
            );
        } else {
            setError("No pudimos registrarte. Intenta de nuevo en un momento.");
        }
        return;
        }
        setEnviado(true);
    };

    return (
        <div className="relative min-h-screen w-full font-['Quicksand',sans-serif] text-[#3b1a1f]">
        <img
            src={background}
            alt="Fondo repostería"
            className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="relative z-10 flex min-h-screen w-full items-center justify-end">
            <div
            className="relative flex min-h-screen w-full flex-col px-8 pb-10 pt-24 shadow-[-6px_0_24px_rgba(0,0,0,.12)] md:w-[500px] md:px-10"
            style={{
                backgroundColor: "#fffaf3",
                backgroundImage: `${NIEVE}, ${NIEVE}`,
                backgroundSize: "160px 160px, 247px 247px",
                backgroundPosition: "0 0, 53px 91px",
            }}
            >
            {/* Guirnalda */}
            <svg
                width="100%"
                height="36"
                aria-hidden="true"
                className="absolute left-0 top-0"
            >
                <defs>
                <pattern
                    id="guirnalda-sorteo"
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
                <rect width="100%" height="36" fill="url(#guirnalda-sorteo)" />
            </svg>

            <img src={logo} alt="Angeliz" className="mx-auto block w-[240px]" />

            {enviado ? (
                <div className="mt-14 text-center">
                <h1 className="text-[26px] font-bold text-[#b0305e]">
                    ¡Listo, ya estás inscrito/a! 🎁
                </h1>
                <p className="mt-4 text-[16px] text-[#1f4a38]">
                    Sortearemos en vivo el {FECHA_SORTEO} y verificaremos tu compra
                    o tu comentario antes del sorteo. Síguenos en @Angeliz.cl para
                    ver a las personas ganadoras.
                </p>
                <a
                    href="https://www.instagram.com/angeliz.cl"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-8 inline-block rounded-full bg-[#1f4a38] px-8 py-3 font-bold text-[#fffaf3]"
                >
                    Ir a nuestro Instagram
                </a>
                </div>
            ) : (
                <>
                <div className="mt-8 text-center">
                    <h1 className="text-[26px] font-bold text-[#b0305e]">
                    Sorteo navideño 🎄
                    </h1>
                    <p className="mt-2 text-[15px] text-[#1f4a38]">
                    Dos premios y dos formas de participar. Inscripciones hasta el{" "}
                    {FECHA_CIERRE}.
                    </p>
                    <ul className="mt-4 space-y-2 rounded-2xl border border-[#c9a742] bg-white/70 px-4 py-3 text-left text-[14px] text-[#1f4a38]">
                    <li>
                        <strong>{PREMIO_CANASTITO}:</strong> con una compra desde{" "}
                        {MONTO_MINIMO}.
                    </li>
                    <li>
                        <strong>{PREMIO_DUO}:</strong> comentando la publicación del
                        sorteo en Instagram.
                    </li>
                    </ul>
                </div>

                <form
                    onSubmit={enviar}
                    noValidate
                    className="mt-8 flex flex-col gap-5"
                >
                    <div>
                    <label htmlFor="nombre" className={labelClase}>
                        Nombre
                    </label>
                    <input
                        id="nombre"
                        className={inputClase}
                        placeholder="Ingresa tu nombre"
                        autoComplete="name"
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                    />
                    </div>

                    <div>
                    <label htmlFor="correo" className={labelClase}>
                        Correo
                    </label>
                    <input
                        id="correo"
                        type="email"
                        inputMode="email"
                        className={inputClase}
                        placeholder="tucorreo@ejemplo.com"
                        autoComplete="email"
                        autoCapitalize="none"
                        value={correo}
                        onChange={(e) => setCorreo(e.target.value)}
                    />
                    </div>

                    <div>
                    <label htmlFor="instagram" className={labelClase}>
                        Instagram
                    </label>
                    <div className="relative">
                        <span className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-[15px] text-[#3b1a1f]/60">
                        @
                        </span>
                        <input
                        id="instagram"
                        className={`${inputClase} !pl-[34px]`}
                        placeholder="tu_usuario"
                        autoCapitalize="none"
                        autoCorrect="off"
                        value={instagram}
                        onChange={(e) => setInstagram(e.target.value)}
                        />
                    </div>
                    </div>

                    {/* Honeypot */}
                    <input
                    type="text"
                    name="web"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="absolute -left-[9999px] h-0 w-0 opacity-0"
                    value={web}
                    onChange={(e) => setWeb(e.target.value)}
                    />

                    <label className="flex cursor-pointer items-start gap-3 text-[14px] font-medium text-[#3b1a1f]">
                    <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 accent-[#1f4a38]"
                        checked={acepta}
                        onChange={(e) => setAcepta(e.target.checked)}
                    />
                    <span>
                        Acepto las bases y que Angeliz.cl use mis datos solo para
                        este sorteo.
                    </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-3 text-[14px] font-medium text-[#3b1a1f]">
                    <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 accent-[#1f4a38]"
                        checked={aceptaPromos}
                        onChange={(e) => setAceptaPromos(e.target.checked)}
                    />
                    <span>
                        Quiero recibir promociones y novedades de Angeliz.cl por
                        correo (opcional). Puedes darte de baja cuando quieras.
                    </span>
                    </label>

                    <details className="text-[13px] text-[#3b1a1f]/80">
                    <summary className="cursor-pointer font-bold text-[#b0305e]">
                        Ver bases
                    </summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                        <li>
                        {PREMIO_CANASTITO}: participan las personas con una compra
                        desde {MONTO_MINIMO}, que Angeliz.cl verifica antes del
                        sorteo.
                        </li>
                        <li>
                        {PREMIO_DUO}: participan quienes comenten la publicación
                        del sorteo en Instagram.
                        </li>
                        <li>
                        Inscribirse en este formulario no basta: hace falta la
                        compra o el comentario. Quien cumpla ambas condiciones
                        participa por los dos premios, pero solo puede ganar uno.
                        Una sola inscripción por persona (por Instagram y por
                        correo).
                        </li>
                        <li>
                        Inscripciones hasta el {FECHA_CIERRE}; sorteo en vivo el{" "}
                        {FECHA_SORTEO}.
                        </li>
                        <li>
                        La persona ganadora será contactada por Instagram.
                        </li>
                        <li>
                        Tus datos se usan solo para este sorteo y no se comparten.
                        Recibirás promociones únicamente si marcas la casilla
                        opcional.
                        </li>
                        <li>
                        Este sorteo no está patrocinado, avalado ni administrado
                        por Instagram.
                        </li>
                    </ul>
                    </details>

                    {error && (
                    <p
                        role="alert"
                        className="rounded-2xl bg-[#FDDEE8] px-4 py-2 text-center text-[14px] font-bold text-[#b0305e]"
                    >
                        {error}
                    </p>
                    )}

                    <button
                    type="submit"
                    disabled={enviando}
                    className="h-[46px] rounded-full bg-[#1f4a38] text-[16px] font-bold text-[#fffaf3] transition hover:brightness-110 disabled:opacity-60"
                    >
                    {enviando ? "Enviando..." : "Participar"}
                    </button>
                </form>
                </>
            )}
            </div>
        </div>
        </div>
    );
    };
