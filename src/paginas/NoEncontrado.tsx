// NotFound.tsx
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { esTemporadaNavidena } from "../utils/temaNavidad";
import { BolaNavidad } from "../componentes/ModuloCliente/BolaNavidad";

export default function NoEncontrado() {
  const navidad = esTemporadaNavidena();
  const fondo = navidad
    ? "fondo-navidad"
    : "bg-gradient-to-br from-pink-50 via-white to-purple-50";

  return (
    <main className={`min-h-screen ${fondo} flex items-center justify-center p-6`}>
      <div className="text-center max-w-2xl mx-auto">

        {navidad ? (
          <>
            {/* 404 con el "0" como bola de Navidad */}
            <h1
              aria-label="404"
              className="mb-5 flex items-center justify-center gap-1.5 text-[120px] md:text-[200px] font-extrabold leading-none text-[#F8BBD0]"
            >
              <span aria-hidden="true">4</span>
              <BolaNavidad className="w-[90px] h-[114px] md:w-[150px] md:h-[190px] -translate-y-2" />
              <span aria-hidden="true">4</span>
            </h1>

            {/* Separador dorado con estrella */}
            <div className="mb-7 flex items-center justify-center gap-2.5">
              <span className="w-12 h-0.5 bg-[#D8B24A]" />
              <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
              <span className="w-12 h-0.5 bg-[#D8B24A]" />
            </div>
          </>
        ) : (
          <div className="mb-8">
            <h1 className="text-9xl font-bold text-transparent bg-clip-text bg-[#f57fa6] mb-4 animate-pulse">
              404
            </h1>
            <div className="w-24 h-1 bg-[#fa3f7d] mx-auto rounded-full" />
          </div>
        )}

        <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
          Página no encontrada
        </h2>

        <p className="text-lg text-gray-600 mb-8 max-w-md mx-auto">
          Lo sentimos, la página que buscas no existe o ha sido movida.
        </p>

        <Link
          to="/"
          className={`inline-block text-white font-semibold px-8 py-4 shadow-lg hover:cursor-pointer transform hover:scale-105 transition-all duration-300 ${
            navidad
              ? "bg-[#6F2521] hover:bg-[#C9A742] rounded-xl"
              : "bg-[#f57fa6] rounded-lg"
          }`}
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}