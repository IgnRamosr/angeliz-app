
    import { Loader2 } from "lucide-react";
    import { esTemporadaNavidena } from "../../utils/temaNavidad";

    interface CargandoProps {
    titulo?: string;
    pantallaCompleta?: boolean;
    }

    export const Cargando = ({
    titulo = "contenido",
    pantallaCompleta = false,
    }: CargandoProps) => {
    const navidad = esTemporadaNavidena();

    const contenedor = pantallaCompleta
        ? "min-h-screen"
        : "min-h-[400px]";

    return (
        <div className={`flex flex-col items-center justify-center ${contenedor} gap-4`}>
        {navidad ? (
            <Loader2 className="w-12 h-12 text-[#6F2521] animate-spin" />
        ) : (
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-pink-500 border-t-transparent" />
        )}

        <p className="text-lg text-gray-600 font-medium">
            Cargando {titulo}...
        </p>
        </div>
    );
    };
