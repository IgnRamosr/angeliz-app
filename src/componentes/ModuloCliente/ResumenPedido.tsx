import type { CarritoItem } from "../../assets/types-interfaces/types";

type Props = {
  items: CarritoItem[];
  fechaEntrega: Date | null;
  metodoEnvio: string;
  horaRetiro: string;
  confirmando: boolean;
  onConfirmar: () => void;
};

export const ResumenPedidoNavidad = ({
  items, fechaEntrega, metodoEnvio, horaRetiro, confirmando, onConfirmar,
}: Props) => {
  const fecha = fechaEntrega
    ? fechaEntrega.toLocaleDateString("es-CL", {
        weekday: "short", day: "numeric", month: "short", year: "numeric",
      })
    : "Sin elegir";

  return (
    <div className="rounded-3xl border-[3px] border-[#D8B24A] bg-[#1F4A3A] bg-[radial-gradient(rgba(255,255,255,0.19)_1.4px,transparent_1.6px)] bg-[length:36px_36px] p-6 sm:p-7 text-white shadow-xl">
      <p className="text-xs font-bold tracking-widest text-[#D8B24A]">EDICIÓN NAVIDAD</p>
      <h2 className="mt-1 mb-5 text-2xl font-extrabold">Resumen del pedido</h2>

      <ul className="space-y-3 border-y border-dashed border-white/40 py-4 text-[15px]">
        {items.map((it) => (
          <li key={it.uid} className="flex justify-between gap-3">
            <span>{it.nombre_producto}</span>
            <b>x{it.tipo_formulario === "galletas" ? it.cantidad : 1}</b>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 py-4 text-sm text-[#E8F1EC]">
        <div className="flex justify-between gap-3"><dt>Fecha</dt><dd className="font-bold capitalize">{fecha}</dd></div>
        <div className="flex justify-between gap-3"><dt>Método</dt><dd className="font-bold">{metodoEnvio}</dd></div>
        {metodoEnvio !== "Delivery" && (
          <div className="flex justify-between gap-3"><dt>Hora</dt><dd className="font-bold">{horaRetiro || "--:--"}</dd></div>
        )}
      </dl>

      <button
        onClick={onConfirmar}
        disabled={confirmando}
        className="w-full rounded-2xl bg-[#D8B24A] py-4 text-lg font-extrabold text-[#3B2A00] transition hover:bg-[#C9A742] hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
      >
        {confirmando ? "Confirmando pedido..." : "Confirmar pedido"}
      </button>
      <p className="mt-3 text-center text-xs text-[#E8F1EC]">
        Al confirmar, enviarás tu solicitud de pedido
      </p>
    </div>
  );
};