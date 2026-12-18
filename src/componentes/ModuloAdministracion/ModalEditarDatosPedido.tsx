import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import type {
  DatosDelivery,
  DatosPedidoEditable,
} from "../../hooks/useOrders";

// ⚠️ Usa los mismos métodos/costos que tu formulario de checkout
export const METODOS_ENVIO = [
  { nombre: "Retiro en tienda", costo: 0 },
  { nombre: "Delivery Santiago Urbano", costo: 0 },
];

const esDeliveryMetodo = (m: string) => m.toLowerCase().includes("delivery");

const DELIVERY_VACIO: DatosDelivery = {
  direccion: "",
  comuna: "",
  calleReferencia: "",
  deptoOCasa: "Casa",
  numeroDepartamento: "",
  observacion: "",
  recibePedidoTitular: true,
  receptorNombre: "",
  receptorApellido: "",
  receptorTelefono: "",
};

function inicial(c: any): DatosPedidoEditable {
  const e = c.entrega;
  return {
    telefono: c.cliente_telefono ?? "",
    correo: c.cliente_email ?? "",
    fechaEntrega: c.fecha_entrega?.split("T")[0] ?? "",
    metodoEnvio: c.metodo_envio ?? "",
    horaRetiro: (c.hora_retiro ?? "").slice(0, 5),
    costoEnvio: Number(c.costo_envio ?? 0),
    delivery: e
      ? {
          direccion: e.direccion ?? "",
          comuna: e.comuna ?? "",
          calleReferencia: e.calle_referencia ?? "",
          deptoOCasa: e.depto_o_casa ?? "Casa",
          numeroDepartamento: e.numero_departamento ?? "",
          observacion: e.observacion ?? "",
          recibePedidoTitular: e.recibe_pedido_titular ?? true,
          receptorNombre: e.receptor_nombre ?? "",
          receptorApellido: e.receptor_apellido ?? "",
          receptorTelefono: e.receptor_telefono ?? "",
        }
      : null,
  };
}

function validar(d: DatosPedidoEditable): string | null {
  if (!d.telefono.trim()) return "El teléfono es obligatorio";
  if (!/^\S+@\S+\.\S+$/.test(d.correo.trim())) return "Correo inválido";
  if (!d.fechaEntrega) return "Indica la fecha de entrega";
  if (!d.metodoEnvio) return "Selecciona el método de envío";

  if (esDeliveryMetodo(d.metodoEnvio)) {
    const del = d.delivery ?? DELIVERY_VACIO;
    if (!del.direccion.trim()) return "La dirección es obligatoria";
    if (!del.comuna.trim()) return "La comuna es obligatoria";
    if (del.deptoOCasa === "Departamento" && !del.numeroDepartamento.trim())
      return "Indica el número de departamento";
    if (!del.recibePedidoTitular && !del.receptorNombre.trim())
      return "Indica quién recibe el pedido";
  } else if (!d.horaRetiro) {
    return "Indica la hora de retiro";
  }
  return null;
}

const inputCls = "mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl";

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}

export default function ModalEditarDatosPedido({
  cabecera,
  enviando,
  onGuardar,
  onCerrar,
}: {
  cabecera: any;
  enviando: boolean;
  onGuardar: (datos: DatosPedidoEditable) => void;
  onCerrar: () => void;
}) {
  const [datos, setDatos] = useState<DatosPedidoEditable>(() => inicial(cabecera));
  const [error, setError] = useState<string | null>(null);

  const esDelivery = esDeliveryMetodo(datos.metodoEnvio);
  const eraDelivery = esDeliveryMetodo(cabecera.metodo_envio ?? "");
  const del = datos.delivery ?? DELIVERY_VACIO;

  const set = <K extends keyof DatosPedidoEditable>(k: K, v: DatosPedidoEditable[K]) =>
    setDatos((d) => ({ ...d, [k]: v }));

  const setDel = (patch: Partial<DatosDelivery>) =>
    setDatos((d) => ({ ...d, delivery: { ...(d.delivery ?? DELIVERY_VACIO), ...patch } }));

  function cambiarMetodo(nombre: string) {
    const m = METODOS_ENVIO.find((x) => x.nombre === nombre);
    setDatos((d) => ({
      ...d,
      metodoEnvio: nombre,
      costoEnvio: m?.costo ?? d.costoEnvio,
    }));
  }

  function guardar() {
    const msg = validar(datos);
    setError(msg);
    if (!msg) onGuardar(datos);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      onClick={() => !enviando && onCerrar()}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-xl font-bold text-gray-800 mb-5">
          Editar datos del pedido #{cabecera.pedido_id}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Campo label="Teléfono">
            <input className={inputCls} value={datos.telefono}
              onChange={(e) => set("telefono", e.target.value)} />
          </Campo>
          <Campo label="Correo">
            <input type="email" className={inputCls} value={datos.correo}
              onChange={(e) => set("correo", e.target.value)} />
          </Campo>
          <Campo label="Fecha de entrega">
            <input type="date" className={inputCls} value={datos.fechaEntrega}
              onChange={(e) => set("fechaEntrega", e.target.value)} />
          </Campo>
          <Campo label="Método de envío">
            <select className={inputCls} value={datos.metodoEnvio}
              onChange={(e) => cambiarMetodo(e.target.value)}>
              {/* conserva el valor actual aunque no esté en la lista */}
              {!METODOS_ENVIO.some((m) => m.nombre === datos.metodoEnvio) && (
                <option value={datos.metodoEnvio}>{datos.metodoEnvio || "—"}</option>
              )}
              {METODOS_ENVIO.map((m) => (
                <option key={m.nombre} value={m.nombre}>{m.nombre}</option>
              ))}
            </select>
          </Campo>

          {!esDelivery && (
            <Campo label="Hora de retiro">
              <input type="time" className={inputCls} value={datos.horaRetiro}
                onChange={(e) => set("horaRetiro", e.target.value)} />
            </Campo>
          )}
          <Campo label="Costo de envío (CLP)">
            <input type="number" min={0} className={inputCls} value={datos.costoEnvio}
              onChange={(e) => set("costoEnvio", Number(e.target.value))} />
          </Campo>
        </div>

        {eraDelivery && !esDelivery && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            Al guardar se eliminarán los datos de delivery de este pedido.
          </div>
        )}

        {esDelivery && (
          <div className="mt-6">
            <h4 className="font-semibold text-gray-800 mb-3">Datos de delivery</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Campo label="Dirección">
                <input className={inputCls} value={del.direccion}
                  onChange={(e) => setDel({ direccion: e.target.value })} />
              </Campo>
              <Campo label="Comuna">
                <input className={inputCls} value={del.comuna}
                  onChange={(e) => setDel({ comuna: e.target.value })} />
              </Campo>
              <Campo label="Calle de referencia">
                <input className={inputCls} value={del.calleReferencia}
                  onChange={(e) => setDel({ calleReferencia: e.target.value })} />
              </Campo>
              <Campo label="Tipo de vivienda">
                <select className={inputCls} value={del.deptoOCasa}
                  onChange={(e) => setDel({ deptoOCasa: e.target.value as DatosDelivery["deptoOCasa"] })}>
                  <option value="Casa">Casa</option>
                  <option value="Departamento">Departamento</option>
                </select>
              </Campo>
              {del.deptoOCasa === "Departamento" && (
                <Campo label="N° departamento">
                  <input className={inputCls} value={del.numeroDepartamento}
                    onChange={(e) => setDel({ numeroDepartamento: e.target.value })} />
                </Campo>
              )}
              <Campo label="Teléfono de contacto adicional">
                <input className={inputCls} value={del.receptorTelefono}
                  onChange={(e) => setDel({ receptorTelefono: e.target.value })} />
              </Campo>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 sm:col-span-2">
                <input type="checkbox" checked={del.recibePedidoTitular}
                  onChange={(e) => setDel({ recibePedidoTitular: e.target.checked })} />
                Recibe el titular
              </label>
              {!del.recibePedidoTitular && (
                <>
                  <Campo label="Nombre de quien recibe">
                    <input className={inputCls} value={del.receptorNombre}
                      onChange={(e) => setDel({ receptorNombre: e.target.value })} />
                  </Campo>
                  <Campo label="Apellido de quien recibe">
                    <input className={inputCls} value={del.receptorApellido}
                      onChange={(e) => setDel({ receptorApellido: e.target.value })} />
                  </Campo>
                </>
              )}
              <div className="sm:col-span-2">
                <Campo label="Observación">
                  <textarea rows={3} className={inputCls} value={del.observacion}
                    onChange={(e) => setDel({ observacion: e.target.value })} />
                </Campo>
              </div>
            </div>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 mt-6">
          <button type="button" onClick={onCerrar} disabled={enviando}
            className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={enviando}
            className="flex-1 px-4 py-3 rounded-xl bg-[#6F2521] text-white font-semibold hover:bg-[#5a1e1a] disabled:opacity-50 flex items-center justify-center gap-2">
            {enviando && <Loader2 className="w-5 h-5 animate-spin" />}
            {enviando ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </div>
    </div>
  );
}