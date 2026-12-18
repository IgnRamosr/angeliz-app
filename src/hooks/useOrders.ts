    //Funciones para traer los pedidos y detalle de pedidos de los usuarios

    import type {
    EstadoPedido,
    PedidoConItems,
    } from "../assets/types-interfaces/types";
    import { supabase } from "../supabase/supabaseClient";

    export type ItemResumenPedido = {
    pedido_id: number;
    item_id: number;
    producto_nombre: string | null;
    tamano_personas: string | null;
    sabor_nombre: string | null;
    cantidad: number | null;
    cantidad_navidad: number | null;
    detalle: string | null;
    detalle_galletas: string | null;
    detalle_minicake: string | null;
    detalle_navidad: string | null;
    item_subtotal: number | null;
    };

    export type DatosDelivery = {
  direccion: string;
  comuna: string;
  calleReferencia: string;
  deptoOCasa: "Casa" | "Departamento";
  numeroDepartamento: string;
  observacion: string;
  recibePedidoTitular: boolean;
  receptorNombre: string;
  receptorApellido: string;
  receptorTelefono: string;
};

export type DatosPedidoEditable = {
  telefono: string;
  correo: string;
  fechaEntrega: string; // yyyy-mm-dd
  metodoEnvio: string;
  horaRetiro: string;   // HH:mm
  costoEnvio: number;
  delivery: DatosDelivery | null;
};

export async function actualizarDatosPedido(
  pedidoId: number,
  d: DatosPedidoEditable,
) {
  const esDelivery = d.metodoEnvio.toLowerCase().includes("delivery");
  const del = d.delivery;

  const { error } = await supabase.rpc("actualizar_datos_pedido", {
    p_pedido_id: pedidoId,
    p_cliente: { telefono: d.telefono, correo: d.correo },
    p_pedido: {
      fecha_entrega: d.fechaEntrega,
      metodo_envio: d.metodoEnvio,
      hora_retiro: esDelivery ? null : d.horaRetiro || null,
      costo_envio: d.costoEnvio,
    },
    p_delivery:
      esDelivery && del
        ? {
            direccion: del.direccion,
            comuna: del.comuna,
            calle_referencia: del.calleReferencia,
            depto_o_casa: del.deptoOCasa,
            numero_departamento: del.numeroDepartamento,
            observacion: del.observacion,
            recibe_pedido_titular: del.recibePedidoTitular,
            receptor_nombre: del.receptorNombre,
            receptor_apellido: del.receptorApellido,
            receptor_telefono: del.receptorTelefono,
          }
        : null,
  });
  if (error) throw new Error(error.message);
}

    export async function listarPedidosUsuario(): Promise<PedidoConItems[]> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Usuario no autenticado");

    const { data, error } = await supabase
        .from("pedidos")
        .select(
        `
                        id,
                        usuario_id,
                        fecha_solicitud,
                        estado,
                        metodo_envio, 
                        hora_retiro, 
                        fecha_entrega,
                        costo_envio,
                        items_pedido(
                            id, producto_id, subtotal,
                            nombre:productos(nombre),
                            formulario_torta(id, item_pedido_id, tamano:tamano_producto(tamano), sabor_nombre:sabores(nombre), agregar_nombre_edad, ruta_imagen_referencia, detalle),
                            formulario_galletas(id, item_pedido_id, cantidad, ruta_imagen_referencia, detalle),
                            formulario_minicake(id, item_pedido_id, sabor_nombre:sabores(nombre), ruta_imagen_referencia, detalle),
                            formulario_navidad(id, item_pedido_id, cantidad, selecciones, detalle)
                        )
                    `,
        )
        .eq("usuario_id", user.id)
        .order("fecha_solicitud", { ascending: false });

    if (error) throw error;

    return (data ?? []) as unknown as PedidoConItems[];
    }

    export async function listarPedidosResumenAdmin(): Promise<any[]> {
    const { data, error } = await supabase
        .from("pedidos_con_contacto")
        .select("*")
        .order("fecha_solicitud", { ascending: false });

    if (error) throw error;
    return data ?? [];
    }

    export async function obtenerPedidoDetalleAdmin(pedidoId: number) {
    const { data, error } = await supabase
        .from("pedido_detalle_admin")
        .select("*")
        .eq("pedido_id", pedidoId)
        .order("item_id", { ascending: true });

    if (error) throw error;

    const { data: entrega } = await supabase
        .from("pedido_delivery_detalle")
        .select("*")
        .eq("pedido_id", pedidoId)
        .maybeSingle();

    const filas = data ?? [];

    // Cabecera (misma en todas las filas)
    const cabecera = filas[0]
        ? {
            pedido_id: filas[0].pedido_id,
            fecha_solicitud: filas[0].fecha_solicitud,
            cliente_nombre: filas[0].cliente_nombre,
            cliente_apellido: filas[0].cliente_apellido,
            cliente_telefono: filas[0].cliente_telefono,
            cliente_email: filas[0].cliente_email,
            estado: filas[0].estado as EstadoPedido | null,
            metodo_envio: filas[0].pedido_metodo_envio,
            hora_retiro: filas[0].pedido_hora_retiro,
            fecha_entrega: filas[0].pedido_fecha_entrega,
            costo_envio: filas[0].pedido_costo_envio ?? 0,
            entrega,
        }
        : null;

    // Ítems (si no hay ítems, queda arreglo vacío)
    const items = filas
        .filter((f) => f.item_id !== null)
        .map((f) => ({
        item_id: f.item_id!,
        cantidad: f.cantidad,
        tipo_formulario: f.tipo_formulario,
        producto_id: f.producto_id,
        producto_nombre: f.producto_nombre,
        producto_imagen: f.producto_imagen,
        tamano_personas: f.tamano_personas,
        sabor_nombre: f.sabor_nombre,
        agregar_nombre_edad: f.agregar_nombre_edad,
        ruta_imagen_referencia: f.ruta_imagen_referencia,
        detalle: f.detalle,
        detalle_galletas: f.detalle_galletas,
        detalle_minicake: f.detalle_minicake,
        detalle_navidad: f.detalle_navidad,
        cantidad_navidad: f.cantidad_navidad,
        selecciones_navidad: f.selecciones_navidad,
        subtotal: f.item_subtotal,
        precio_base: f.producto_precio_base,
        }));

    return { cabecera, items };
    }

    export async function obtenerDetallesEntregaPorPedidos(pedidoIds: number[]) {
    if (pedidoIds.length === 0) return new Map<number, any>();

    const { data, error } = await supabase
        .from("pedido_delivery_detalle")
        .select("*")
        .in("pedido_id", pedidoIds);

    if (error) throw error;

    return new Map((data ?? []).map((fila) => [fila.pedido_id, fila]));
    }

    export async function actualizarEstadoPedido(
    pedidoId: number,
    nuevoEstado: EstadoPedido,
    ): Promise<void> {
    const { error } = await supabase
        .from("pedidos")
        .update({ estado: nuevoEstado })
        .eq("id", pedidoId);

    if (error) throw error;
    }

    export async function eliminarPedido(id: number) {
    const { data, error } = await supabase
        .from("pedidos")
        .delete()
        .eq("id", id)
        .select("id");

    if (error) throw error;
    if (!data || data.length === 0) {
        throw new Error("No se pudo eliminar el pedido (revisa los permisos RLS).");
    }
    }

    export async function eliminarItemPedido(itemId: number): Promise<void> {
    const { error } = await supabase.rpc("eliminar_item_pedido", {
        p_item_id: itemId,
    });

    if (error) throw error;
    }

    export async function modificarItemPedido(
    itemId: number,
    datos: Record<string, unknown>,
    ) {
    const { data, error } = await supabase.rpc("modificar_item_pedido", {
        p_item_id: itemId,
        p_datos: datos,
    });
    if (error) throw new Error(error.message);
    return data as {
        item_id: number;
        pedido_id: number;
        tipo_formulario: string;
        ruta_imagen_anterior: string | null;
        ruta_imagen_nueva: string | null;
    };
    }

    export async function obtenerOpcionesEdicion(productoId: number | null) {
    const [sab, tam] = await Promise.all([
        supabase.from("sabores").select("id, nombre").order("nombre"),
        productoId
        ? supabase
            .from("tamano_producto")
            .select("id, tamano")
            .eq("producto_id", productoId)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (sab.error) throw new Error(sab.error.message);
    if (tam.error) throw new Error(tam.error.message);
    return {
        sabores: (sab.data ?? []) as { id: number; nombre: string }[],
        tamanos: (tam.data ?? []) as { id: number; tamano: string }[],
    };
    }

    export async function agregarItemPedido(
    pedidoId: number,
    productoId: number,
    datos: Record<string, unknown>,
    subtotal: number,
    ) {
    const { data, error } = await supabase.rpc("agregar_item_pedido", {
        p_pedido_id: pedidoId,
        p_producto_id: productoId,
        p_datos: datos,
        p_subtotal: subtotal,
    });
    if (error) throw new Error(error.message);
    return data as {
        item_id: number;
        pedido_id: number;
        tipo_formulario: string;
    };
    }

    export async function obtenerCatalogoProductos() {
    const { data, error } = await supabase
        .from("productos")
        .select("id, nombre, tipo_formulario, precio_base")
        .order("nombre");
    if (error) throw new Error(error.message);
    return (data ?? []) as {
        id: number;
        nombre: string;
        tipo_formulario: string;
        precio_base: number | null;
    }[];
    }

    export async function obtenerResumenPorPedidos(pedidoIds: number[]) {
    const resultado = new Map<number, ItemResumenPedido[]>();
    if (pedidoIds.length === 0) return resultado;

    const { data, error } = await supabase
        .from("pedido_detalle_admin")
        .select(
        "pedido_id, item_id, producto_nombre, tamano_personas, sabor_nombre, cantidad, cantidad_navidad, detalle, detalle_galletas, detalle_minicake, detalle_navidad, item_subtotal",
        )
        .in("pedido_id", pedidoIds);

    if (error) throw error;

    for (const fila of data ?? []) {
        if (fila.item_id == null) continue; // pedido sin ítems (viene del LEFT JOIN)
        const lista = resultado.get(fila.pedido_id) ?? [];
        lista.push(fila as ItemResumenPedido);
        resultado.set(fila.pedido_id, lista);
    }

    return resultado;
    }
