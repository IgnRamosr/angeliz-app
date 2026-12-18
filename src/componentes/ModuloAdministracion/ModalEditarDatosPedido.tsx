// componentes/Admin/ModalEditarDatosPedido.tsx
import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import type { DatosDelivery, DatosPedidoEditable } from "../../hooks/useOrders";
import {
  METODOS_ENVIO,
  HORAS_DIA,
  obtenerMetodo,
  calcularCostoEnvio,
  fechaPermitida,
  obtenerReglaFecha,
  obtenerRangoHorario,
  horaDisponible,
  comunasDeMetodo,
  type MetodoEnvio,
} from "../../utils/MetodoEnvio"; 

/* ───────────────────────── Helpers ───────────────────────── */

const esDeliveryMetodo = (m: string) => m.toLowerCase().includes("delivery");

// "2026-12-21" → Date local (evita el corrimiento por zona horaria de new Date("2026-12-21"))
const aFecha = (ymd: string): Date | null => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
};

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

function motivoFechaInvalida(metodo: MetodoEnvio, fecha: Date): string {
  const regla = obtenerReglaFecha(fecha);
  if (regla && !regla.metodosPermitidos.includes(metodo.value))
    return regla.mensaje;
  if (metodo.fechaMinima && fecha < metodo.fechaMinima)
    return `${metodo.label} está disponible desde el ${metodo.fechaMinima.toLocaleDateString("es-CL")}.`;
  return `${metodo.label} no tiene entregas ese día de la semana.`;
}

function validar(d: DatosPedidoEditable): string | null {
  if (!d.telefono.trim()) return "El teléfono es obligatorio";
  if (!/^\S+@\S+\.\S+$/.test(d.correo.trim())) return "Correo inválido";
  if (!d.metodoEnvio) return "Selecciona el método de envío";

  const metodo = obtenerMetodo(d.metodoEnvio); // undefined si es un valor antiguo
  const fecha = aFecha(d.fechaEntrega);
  if (!fecha) return "Indica la fecha de entrega";
  if (metodo && !fechaPermitida(metodo, fecha))
    return motivoFechaInvalida(metodo, fecha);

  const esDelivery = esDeliveryMetodo(d.metodoEnvio);
  const sinHora = metodo?.sinHora ?? esDelivery;

  if (!sinHora) {
    if (!d.horaRetiro) return "Indica la hora";
    if (
      metodo &&
      !horaDisponible(d.horaRetiro, obtenerRangoHorario(metodo, fecha))
    )
      return "La hora está fuera del horario del método de envío";
  }

  if (esDelivery) {
    const del = d.delivery ?? DELIVERY_VACIO;
    const comunas = comunasDeMetodo(metodo);
    if (!del.direccion.trim()) return "La dirección es obligatoria";
    if (!del.comuna.trim()) return "La comuna es obligatoria";
    if (comunas.length && !comunas.includes(del.comuna))
      return "La comuna no pertenece a este tipo de delivery";
    if (del.deptoOCasa === "Departamento" && !del.numeroDepartamento.trim())
      return "Indica el número de departamento";
    if (!del.recibePedidoTitular && !del.receptorNombre.trim())
      return "Indica quién recibe el pedido";
  }
  return null;
}

/* ───────────────────────── UI auxiliar ───────────────────────── */

const inputCls = "mt-1 w-full px-3 py-2 border-2 border-gray-200 rounded-xl";

function Campo({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}

/* ───────────────────────── Componente ───────────────────────── */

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
  const [datos, setDatos] = useState<DatosPedidoEditable>(() =>
    inicial(cabecera),
  );
  const [error, setError] = useState<string | null>(null);

  const metodo = obtenerMetodo(datos.metodoEnvio);
  const fecha = aFecha(datos.fechaEntrega);
  const esDelivery = esDeliveryMetodo(datos.metodoEnvio);
  const eraDelivery = esDeliveryMetodo(cabecera.metodo_envio ?? "");
  const sinHora = metodo?.sinHora ?? esDelivery;
  const del = datos.delivery ?? DELIVERY_VACIO;

  const rango = obtenerRangoHorario(metodo, fecha);
  // Sin 3.er/4.º argumento: el admin puede agendar para hoy sin el margen de 60 min del cliente
  const horas: string[] = HORAS_DIA.filter((h: string) =>
    horaDisponible(h, rango),
  );
  const comunas: string[] = comunasDeMetodo(metodo);

  const fechaInvalida =
    metodo && fecha && !fechaPermitida(metodo, fecha)
      ? motivoFechaInvalida(metodo, fecha)
      : null;

  const set = <K extends keyof DatosPedidoEditable>(
    k: K,
    v: DatosPedidoEditable[K],
  ) => setDatos((d) => ({ ...d, [k]: v }));

  const setDel = (patch: Partial<DatosDelivery>) =>
    setDatos((d) => ({
      ...d,
      delivery: { ...(d.delivery ?? DELIVERY_VACIO), ...patch },
    }));

  // Cambia método y/o fecha y deja el resto coherente
  function cambiarEnvio(
    patch: Partial<Pick<DatosPedidoEditable, "metodoEnvio" | "fechaEntrega">>,
  ) {
    setDatos((d) => {
      const n = { ...d, ...patch };
      const m = obtenerMetodo(n.metodoEnvio);
      if (!m) return n; // valor antiguo: no tocamos costo ni hora

      n.costoEnvio = calcularCostoEnvio(m, aFecha(n.fechaEntrega));

      const r = obtenerRangoHorario(m, aFecha(n.fechaEntrega));
      if (m.sinHora || !r || n.horaRetiro < r.desde || n.horaRetiro > r.hasta)
        n.horaRetiro = "";

      const cs = comunasDeMetodo(m);
      if (n.delivery && cs.length && !cs.includes(n.delivery.comuna))
        n.delivery = { ...n.delivery, comuna: "" };

      return n;
    });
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
            <input
              className={inputCls}
              value={datos.telefono}
              onChange={(e) => set("telefono", e.target.value)}
            />
          </Campo>
          <Campo label="Correo">
            <input
              type="email"
              className={inputCls}
              value={datos.correo}
              onChange={(e) => set("correo", e.target.value)}
            />
          </Campo>

          <Campo label="Método de envío">
            <select
              className={inputCls}
              value={datos.metodoEnvio}
              onChange={(e) => cambiarEnvio({ metodoEnvio: e.target.value })}
            >
              {/* conserva un valor antiguo que ya no esté en la configuración */}
              {!metodo && (
                <option value={datos.metodoEnvio}>
                  {datos.metodoEnvio || "—"}
                </option>
              )}
              {METODOS_ENVIO.map((m: MetodoEnvio) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </Campo>
          <Campo label="Fecha de entrega">
            <input
              type="date"
              className={inputCls}
              value={datos.fechaEntrega}
              onChange={(e) => cambiarEnvio({ fechaEntrega: e.target.value })}
            />
          </Campo>

          {!sinHora && (
            <Campo label={metodo?.etiquetaHora ?? "Hora de retiro"}>
              <select
                className={inputCls}
                value={datos.horaRetiro}
                onChange={(e) => set("horaRetiro", e.target.value)}
              >
                <option value="">— Selecciona —</option>
                {/* conserva la hora guardada si no calza con la grilla actual */}
                {datos.horaRetiro && !horas.includes(datos.horaRetiro) && (
                  <option value={datos.horaRetiro}>{datos.horaRetiro}</option>
                )}
                {horas.map((h: string) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </Campo>
          )}
          <Campo label="Costo de envío (CLP)">
            <input
              type="number"
              min={0}
              className={inputCls}
              value={datos.costoEnvio}
              onChange={(e) => set("costoEnvio", Number(e.target.value))}
            />
          </Campo>
        </div>

        {metodo?.mensaje && (
          <p className="mt-3 text-xs text-gray-500 whitespace-pre-line bg-gray-50 border border-gray-200 rounded-xl p-3">
            {metodo.mensaje}
          </p>
        )}

        {fechaInvalida && (
          <p className="mt-3 flex items-start gap-2 text-sm text-red-600">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            {fechaInvalida}
          </p>
        )}

        {eraDelivery && !esDelivery && (
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            Al guardar se eliminarán los datos de delivery de este pedido.
          </div>
        )}

        {esDelivery && (
          <div className="mt-6">
            <h4 className="font-semibold text-gray-800 mb-3">
              Datos de delivery
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Campo label="Dirección">
                <input
                  className={inputCls}
                  value={del.direccion}
                  onChange={(e) => setDel({ direccion: e.target.value })}
                />
              </Campo>

              <Campo label="Comuna">
                <select
                  className={inputCls}
                  value={del.comuna}
                  onChange={(e) => setDel({ comuna: e.target.value })}
                >
                  <option value="">— Selecciona —</option>
                  {/* si la comuna guardada ya no está en la lista, se conserva visible */}
                  {del.comuna && !comunas.includes(del.comuna) && (
                    <option value={del.comuna}>{del.comuna}</option>
                  )}
                  {comunas.map((c: string) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo label="Calle de referencia">
                <input
                  className={inputCls}
                  value={del.calleReferencia}
                  onChange={(e) => setDel({ calleReferencia: e.target.value })}
                />
              </Campo>
              <Campo label="Tipo de vivienda">
                <select
                  className={inputCls}
                  value={del.deptoOCasa}
                  onChange={(e) =>
                    setDel({
                      deptoOCasa: e.target.value as DatosDelivery["deptoOCasa"],
                    })
                  }
                >
                  <option value="Casa">Casa</option>
                  <option value="Departamento">Departamento</option>
                </select>
              </Campo>
              {del.deptoOCasa === "Departamento" && (
                <Campo label="N° departamento">
                  <input
                    className={inputCls}
                    value={del.numeroDepartamento}
                    onChange={(e) =>
                      setDel({ numeroDepartamento: e.target.value })
                    }
                  />
                </Campo>
              )}
              <Campo label="Teléfono de contacto adicional">
                <input
                  className={inputCls}
                  value={del.receptorTelefono}
                  onChange={(e) => setDel({ receptorTelefono: e.target.value })}
                />
              </Campo>

              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={del.recibePedidoTitular}
                  onChange={(e) =>
                    setDel({ recibePedidoTitular: e.target.checked })
                  }
                />
                Recibe el titular
              </label>

              {!del.recibePedidoTitular && (
                <>
                  <Campo label="Nombre de quien recibe">
                    <input
                      className={inputCls}
                      value={del.receptorNombre}
                      onChange={(e) =>
                        setDel({ receptorNombre: e.target.value })
                      }
                    />
                  </Campo>
                  <Campo label="Apellido de quien recibe">
                    <input
                      className={inputCls}
                      value={del.receptorApellido}
                      onChange={(e) =>
                        setDel({ receptorApellido: e.target.value })
                      }
                    />
                  </Campo>
                </>
              )}

              <div className="sm:col-span-2">
                <Campo label="Observación">
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={del.observacion}
                    onChange={(e) => setDel({ observacion: e.target.value })}
                  />
                </Campo>
              </div>
            </div>
          </div>
        )}

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={onCerrar}
            disabled={enviando}
            className="flex-1 px-4 py-3 rounded-xl border-2 border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={guardar}
            disabled={enviando}
            className="flex-1 px-4 py-3 rounded-xl bg-[#6F2521] text-white font-semibold hover:bg-[#5a1e1a] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {enviando && <Loader2 className="w-5 h-5 animate-spin" />}
            {enviando ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </div>
    </div>
  );
}