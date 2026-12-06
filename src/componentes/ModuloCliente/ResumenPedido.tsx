import type { CarritoItem } from "../../assets/types-interfaces/types";
import { formatearPrecio } from "./FormularioNavidad";

type Props = {
  items: CarritoItem[];
  fechaEntrega: Date | null;
  metodoEnvio: string;
  horaRetiro: string;
  confirmando: boolean;
  costoEnvio: number;
  onConfirmar: () => void;
  total?: number;
  envioPendiente?: boolean;
};

// Tipos de formulario cuya cantidad se muestra tal cual; el resto cuenta como 1 unidad
const TIPOS_CON_CANTIDAD = ["galletas", "navidad"];

export const ResumenPedidoNavidad = ({
  items,
  fechaEntrega,
  metodoEnvio,
  horaRetiro,
  confirmando,
  onConfirmar,
  costoEnvio,
  total,
  envioPendiente = false,
}: Props) => {
  const esDelivery = metodoEnvio.startsWith("Delivery");
  const fecha = fechaEntrega
    ? fechaEntrega.toLocaleDateString("es-CL", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Sin elegir";

  return (
    <div className="rounded-3xl border-[3px] border-[#D8B24A] bg-[#1F4A3A] bg-[radial-gradient(rgba(255,255,255,0.19)_1.4px,transparent_1.6px)] bg-[length:36px_36px] p-6 sm:p-7 text-white shadow-xl">
      <p className="text-xs font-bold tracking-widest text-[#D8B24A]">
        EDICIÓN NAVIDAD
      </p>
      <h2 className="mt-1 mb-5 text-2xl font-extrabold">Resumen del pedido</h2>

      <ul className="space-y-3 border-y border-dashed border-white/40 py-4 text-[15px]">
        {items.map((it) => (
          <li key={it.uid} className="flex justify-between gap-3">
            <span>{it.nombre_producto}</span>
            <b>
              x
              {TIPOS_CON_CANTIDAD.includes(it.tipo_formulario)
                ? it.cantidad
                : 1}
            </b>
          </li>
        ))}
      </ul>

      <dl className="space-y-2 py-4 text-sm text-[#E8F1EC]">
        <div className="flex justify-between gap-3">
          <dt>Fecha</dt>
          <dd className="font-bold capitalize">{fecha}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Método</dt>
          <dd className="font-bold">{metodoEnvio}</dd>
        </div>
        {metodoEnvio && !esDelivery && (
          <div className="flex justify-between gap-3">
            <dt>Hora</dt>
            <dd className="font-bold">{horaRetiro || "--:--"}</dd>
          </div>
        )}
        {metodoEnvio && (
          <div className="flex justify-between gap-3">
            <dt>Envío</dt>
            <dd className="font-bold">
              {envioPendiente
                ? "Elige una fecha"
                : costoEnvio > 0
                  ? formatearPrecio(costoEnvio)
                  : "Sin costo"}
            </dd>
          </div>
        )}
      </dl>

      {total !== undefined && total > 0 && (
        <div className="mb-5 flex items-baseline justify-between gap-3 border-t border-dashed border-white/40 pt-4">
          <span className="text-sm font-bold tracking-widest text-[#D8B24A]">
            TOTAL{envioPendiente ? " (sin envío)" : ""}
          </span>
          <span className="text-3xl font-extrabold">
            {formatearPrecio(total)}
          </span>
        </div>
      )}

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
