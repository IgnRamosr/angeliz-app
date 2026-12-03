import { useEffect, useState } from "react"
import { CheckCircle, MessageCircle, ArrowRight, Star, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { esTemporadaNavidena } from "../utils/temaNavidad";
import { AceboNavidad } from "../componentes/ModuloCliente/AceboNavidad";

export const AgradecimientoPostCompra = () => {

    const redirigir = useNavigate();

    const [segundosRestantes, setSegundosRestantes] = useState<number>(20);

    const navidad = esTemporadaNavidena();
    const fondo = navidad
        ? "fondo-navidad"
        : "bg-gradient-to-br from-pink-50 via-white to-purple-50";

    useEffect(() => {
        const intervalo = setInterval(() => {
            setSegundosRestantes((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);

        return () => clearInterval(intervalo);
    }, []);

    useEffect(() => {
        if (segundosRestantes === 0) redirigir("/");
    }, [segundosRestantes]);

    return (
        <div className={`min-h-screen ${fondo} flex items-center justify-center px-4 py-8`}>
            <div className="max-w-md w-full">

                <div className="relative">
                    {/* Acebos en las esquinas superiores */}
                    {navidad && (
                        <>
                            <AceboNavidad className="absolute -top-7 -left-4 z-10 pointer-events-none" />
                            <AceboNavidad className="absolute -top-7 -right-4 z-10 pointer-events-none scale-x-[-1]" />
                        </>
                    )}

                    {/* Card principal */}
                    <div className={`bg-white shadow-2xl p-8 sm:p-10 text-center transform animate-fadeIn ${navidad ? "rounded-[28px]" : "rounded-3xl"}`}>

                        {/* Ícono de éxito */}
                        <div className="mb-6 flex justify-center">
                            {navidad ? (
                                <div className="w-28 h-28 rounded-full bg-[#1F4A3A] border-4 border-[#D8B24A] shadow-[0_0_0_8px_rgba(216,178,74,0.2),0_10px_30px_rgba(31,74,58,0.35)] flex items-center justify-center">
                                    <CheckCircle className="w-14 h-14 text-white" strokeWidth={2.4} />
                                </div>
                            ) : (
                                <div className="relative">
                                    <div className="absolute inset-0 bg-green-400 rounded-full blur-xl opacity-50 animate-pulse"></div>
                                    <div className="relative bg-gradient-to-br from-green-400 to-green-500 rounded-full p-6 shadow-lg">
                                        <CheckCircle className="w-16 h-16 text-white" strokeWidth={2.5} />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Título */}
                        <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-4">
                            ¡Solicitud Exitosa!
                        </h1>

                        {/* Mensaje principal */}
                        <div className="mb-6">
                            <p className="text-gray-600 text-base sm:text-lg leading-relaxed mb-4">
                                ¡Tu pedido está casi listo! Solo falta un último paso: nos pondremos en contacto contigo por WhatsApp para confirmar los detalles y finalizar la solicitud.
                            </p>

                            <div className={`flex items-center justify-center gap-2 rounded-full px-4 py-2 mx-auto ${navidad ? "text-[#1F4A3A] bg-[#EAF3EE]" : "text-green-600 bg-green-50"}`}>
                                <MessageCircle className="w-5 h-5" />
                                <span className="font-semibold text-sm">Pronto te escribiremos</span>
                            </div>
                            {/* Información sobre la reserva del pedido */}
                            <div className={`flex items-start gap-3 text-left rounded-xl p-4 mt-5 ${navidad
                                    ? "bg-[#FFF8E8] border border-[#D8B24A]/40 text-[#6F2521]"
                                    : "bg-blue-50 border border-blue-100 text-blue-800"
                                }`}>
                                <Info className="w-5 h-5 shrink-0 mt-0.5" />

                                <p className="text-sm leading-relaxed">
                                    <span className="font-bold">Importante:</span>{" "}
                                    Tu pedido quedará reservado solamente una vez realizado el pago o abono correspondiente.
                                </p>
                            </div>
                        </div>

                        {/* Separador decorativo */}
                        {navidad ? (
                            <div className="flex items-center justify-center gap-2.5 mb-6">
                                <span className="w-10 h-0.5 bg-[#D8B24A]"></span>
                                <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
                                <span className="w-10 h-0.5 bg-[#D8B24A]"></span>
                            </div>
                        ) : (
                            <div className="w-16 h-1 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full mx-auto mb-6"></div>
                        )}

                        {/* Contador de redirección */}
                        <div className={`rounded-2xl p-6 mb-6 ${navidad ? "bg-[#FFEFF3]" : "bg-gradient-to-br from-pink-50 to-purple-50"}`}>
                            <p className="text-gray-700 font-medium mb-3">
                                Serás redirigido al menú principal en:
                            </p>
                            <div className="flex items-center justify-center gap-3">
                                <div className="bg-white rounded-xl px-6 py-3 shadow-md">
                                    <span className={`text-4xl font-bold ${navidad ? "text-[#6F2521]" : "bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent"}`}>
                                        {segundosRestantes}
                                    </span>
                                </div>
                                <span className="text-gray-600 font-medium">
                                    {segundosRestantes === 1 ? 'segundo' : 'segundos'}
                                </span>
                            </div>
                        </div>

                        {/* Botón para ir inmediatamente */}
                        <button
                            onClick={() => redirigir("/")}
                            className={`w-full text-white py-3 rounded-xl font-semibold hover:shadow-lg hover:cursor-pointer transition-all duration-300 transform hover:-translate-y-1 flex items-center justify-center gap-2 ${navidad
                                    ? "bg-[#6F2521] hover:bg-[#C9A742]"
                                    : "bg-gradient-to-r from-pink-500 to-purple-500"
                                }`}
                        >
                            Ir al menú ahora
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Mensaje adicional */}
                {navidad ? (
                    <p className="flex items-center justify-center gap-2 text-gray-600 text-sm mt-6">
                        <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
                        Gracias por confiar en nosotros esta Navidad
                        <Star className="w-3.5 h-3.5 fill-[#D8B24A] text-[#D8B24A]" />
                    </p>
                ) : (
                    <p className="text-center text-gray-500 text-sm mt-6">
                        Gracias por confiar en nosotros 🍰
                    </p>
                )}
            </div>
        </div>
    );
}