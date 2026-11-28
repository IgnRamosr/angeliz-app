    import { Link } from "react-router-dom"
    import { esTemporadaNavidena } from "../../utils/temaNavidad"

    type Props = {
    imagenPrincipal?: string
    imagenSecundaria?: string
    rutaBoton: string
    }

    const FONDO_NIEVE = {
    backgroundImage: [
    "radial-gradient(circle, rgba(255,255,255,.55) 2px, transparent 2.5px)",
    "radial-gradient(circle, rgba(255,255,255,.35) 1.5px, transparent 2px)",
    "radial-gradient(circle, rgba(255,255,255,.25) 1px, transparent 1.5px)",
    "radial-gradient(circle, rgba(255,255,255,.4) 2.5px, transparent 3px)",
    ].join(", "),
    backgroundSize: "97px 97px, 61px 61px, 37px 37px, 143px 143px",
    backgroundPosition: "0 0, 23px 41px, 14px 9px, 71px 58px",
    }

    const Imagen = ({ src, alt, className }: { src?: string; alt: string; className: string }) =>
    src
        ? <img src={src} alt={alt} className={`${className} object-cover`} />
        : <div className={`${className} bg-white/15`} />

    const CLASE_BOTON =
    "inline-block bg-[#fffaf3] text-[#1f4a38] font-bold px-7 py-3.5 rounded-full hover:bg-white transition-colors"

    export const HeroNavidad = ({ imagenPrincipal, imagenSecundaria, rutaBoton }: Props) => {
    if (!esTemporadaNavidena()) return null

    return (
        <section
        className="mx-4 sm:mx-8 lg:mx-16 mt-7 rounded-[32px] bg-[#1f4a38] text-[#fffaf3] p-8 lg:p-14 flex flex-col lg:flex-row items-center gap-10 lg:gap-14"
        style={FONDO_NIEVE}
        >
        <div className="flex-1">
            <span className="inline-block bg-[#e3c06f] text-[#1f4a38] font-bold text-sm px-4 py-1.5 rounded-2xl">
            Edición Navidad
            </span>
            <h1 className="mt-4 mb-4 text-4xl lg:text-5xl font-bold leading-tight">
            Dulces para tu Navidad
            </h1>
            <p className="mb-7 text-lg text-[#f3e6d3] leading-relaxed">
            Tortas, minicakes y galletas temáticas para compartir en familia.
            </p>
            {rutaBoton.startsWith("#")
                ? <a href={rutaBoton} className={CLASE_BOTON}>Pedir mi torta navideña</a>
                : <Link to={rutaBoton} className={CLASE_BOTON}>Pedir mi torta navideña</Link>}
        </div>

        <div className="relative w-full max-w-[400px] aspect-square shrink-0">
            <Imagen
            src={imagenPrincipal}
            alt="Torta navideña de Angeliz"
            className="w-full h-full rounded-[28px] border-[6px] border-[#fffaf3]"
            />
            <Imagen
            src={imagenSecundaria}
            alt="MiniCake de Angeliz"
            className="absolute -right-2 -bottom-2 lg:-right-7 lg:-bottom-7 w-28 lg:w-36 aspect-square rounded-full border-[6px] border-[#e3c06f]"
            />
        </div>
        </section>
    )
    }