import { Link } from "react-router-dom"
import type { MouseEvent } from "react"
import { esTemporadaNavidena } from "../../utils/temaNavidad"

type DatosEsfera = { src?: string; alt: string; }

type Props = {
  imagenPrincipal?: string
  esferas?: DatosEsfera[]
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

const CLASE_BOTON =
  "inline-block bg-[#fffaf3] text-[#1f4a38] font-bold px-7 py-3.5 rounded-full hover:bg-white transition-colors"

// Posición y tamaño de cada esfera (px). Se ven solo desde xl.
const CONFIG_ESFERAS = [
  { left: 84, hilo: 18, tam: 78, borde: "#e3c06f" },
  { left: 200, hilo: 48, tam: 68, borde: "#fffaf3" },
  { left: 308, hilo: 28, tam: 88, borde: "#e3c06f" },
  { left: 440, hilo: 58, tam: 64, borde: "#f3b8cc" },
]

const Imagen = ({ src, alt, className }: { src?: string; alt: string; className: string }) =>
  src
    ? <img src={src} alt={alt} className={`${className} object-cover`} />
    : <div className={`${className} bg-white/15`} />

const Esfera = ({ esfera, config }: { esfera: DatosEsfera; config: (typeof CONFIG_ESFERAS)[number] }) => (
  <a
    aria-label={esfera.alt}
    className="absolute top-0 hidden xl:flex flex-col items-center"
    style={{ left: config.left, width: config.tam }}
  >
    <span className="block w-0.5 bg-[#e3c06f]" style={{ height: config.hilo }} />
    <span className="block w-5 h-3.5 bg-[#e3c06f] rounded-t-[5px] rounded-b-sm" />
    <Imagen
      src={esfera.src}
      alt={esfera.alt}
      className="-mt-0.5 rounded-full border-4 shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
    />
  </a>
)

export const HeroNavidad = ({ imagenPrincipal, esferas = [], rutaBoton }: Props) => {
  if (!esTemporadaNavidena()) return null

  const irASeccion = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    document
      .getElementById(rutaBoton.slice(1))
      ?.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "start" })
  }

  return (
    <section
      className="relative mx-4 sm:mx-8 lg:mx-16 mt-7 rounded-[32px] bg-[#1f4a38] text-[#fffaf3] p-8 lg:p-14 flex flex-col lg:flex-row items-center gap-10 lg:gap-14"
      style={FONDO_NIEVE}
    >
      <div className="flex-1 xl:pt-16">
        <span className="inline-block bg-[#e3c06f] text-[#1f4a38] font-bold text-sm px-4 py-1.5 rounded-2xl">
          Edición Navidad
        </span>
        <h1 className="mt-4 mb-7 text-4xl xl:text-[44px] font-bold leading-[1.12]">
          Endulza tu navidad con nuestras galletas temáticas
        </h1>
        {rutaBoton.startsWith("#")
          ? <a href={rutaBoton} onClick={irASeccion} className={CLASE_BOTON}>Realizar mi pedido</a>
          : <Link to={rutaBoton} className={CLASE_BOTON}>Realizar mi pedido</Link>}
      </div>

      <Imagen
        src={imagenPrincipal}
        alt="Torta navideña de Angeliz"
        className="w-full max-w-[400px] aspect-square shrink-0 rounded-[28px] border-[6px] border-[#fffaf3]"
      />

      {esferas.slice(0, CONFIG_ESFERAS.length).map((esfera, i) => (
        <Esfera key={i} esfera={esfera} config={CONFIG_ESFERAS[i]} />
      ))}
    </section>
  )
}