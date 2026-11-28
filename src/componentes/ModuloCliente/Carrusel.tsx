import { type PropsWithChildren, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { esTemporadaNavidena } from "../../utils/temaNavidad";

type Props = PropsWithChildren<{ className?: string }>;

const CLASE_FLECHA =
  "hidden md:flex absolute top-[138px] z-10 h-11 w-11 items-center justify-center rounded-full border-2 border-[#e3c06f] bg-[#1f4a38] text-[#fffaf3] cursor-pointer transition-opacity disabled:opacity-40 disabled:cursor-default";

export default function CarruselHorizontal({ children, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const navidad = esTemporadaNavidena();
  const [alInicio, setAlInicio] = useState(true);
  const [alFinal, setAlFinal] = useState(true);

  const actualizar = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setAlInicio(el.scrollLeft <= 1);
    setAlFinal(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    actualizar();
    const observador = new ResizeObserver(actualizar);
    observador.observe(el);
    if (el.firstElementChild) observador.observe(el.firstElementChild);
    return () => observador.disconnect();
  }, [actualizar]);

  const mover = (direccion: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direccion * el.clientWidth * 0.8, behavior: reducir ? "auto" : "smooth" });
  };

  const claseBarra = navidad
    ? "barra-navidad px-4 lg:px-14"
    : "px-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100/50 hover:scrollbar-thumb-gray-400";

  return (
    <div className={`relative max-lg:w-full w-full min-w-0 max-w-full ${className ?? ""}`}>
      <div
        ref={ref}
        onScroll={actualizar}
        className={`flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory pt-4 pb-10 transition-all duration-200 ${claseBarra}`}
      >
        <div className="flex gap-6 mx-auto">{children}</div>
      </div>

      {navidad && (
        <>
          <div
            aria-hidden="true"
            className={` hidden lg:block pointer-events-none absolute left-0 top-0 bottom-8 w-20 bg-gradient-to-r from-[#FFFAF3] to-transparent transition-opacity ${alInicio ? "opacity-0" : "opacity-100"}`}
          />
          <div
            aria-hidden="true"  
            className={` hidden lg:block pointer-events-none absolute right-0 top-0 bottom-8 w-20 bg-gradient-to-l from-[#FFFAF3] to-transparent transition-opacity ${alFinal ? "opacity-0" : "opacity-100"}`}
          />
          <button
            type="button"
            aria-label="Productos anteriores"
            onClick={() => mover(-1)}
            disabled={alInicio}
            className={`${CLASE_FLECHA} left-1`}
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label="Productos siguientes"
            onClick={() => mover(1)}
            disabled={alFinal}
            className={`${CLASE_FLECHA} right-1`}
          >
            <ChevronRight size={20} strokeWidth={2.5} />
          </button>
        </>
      )}
    </div>
  );
}