//Funciones para interactuar con el carrito

import type { CarritoItem, DatosEntregaDelivery, DatosEnvioPedido  } from "../assets/types-interfaces/types";
import type { datosFormContacto } from '../assets/types-interfaces/interfaces';
import { supabase } from "../supabase/supabaseClient"
import { obtenerMetodo, calcularCostoEnvio } from "../utils/MetodoEnvio";



const parseFechaLocal = (iso: string) => {
    const [y, m, d] = iso.split("T")[0].split("-").map(Number);
    return new Date(y, m - 1, d);
};

export const obtenerUsuario = async () => {
    const {data, error} = await supabase.auth.getUser();
    if(error||!data.user){
        console.error("No hay usuario autenticado");
        return;
    }
    const usuarioId = data.user.id;
    return usuarioId;
}

const esAnonimo = async (): Promise<boolean> => {
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    return !!u && ( (u as any).is_anonymous ?? u?.app_metadata?.provider === "anon" );
};

const guardarContacto = async (userId: string| undefined, c: datosFormContacto) => {
    // Reglas: si crearCuenta => correo y password obligatorios
    if (c.crearCuenta) {
        if (!c.email?.trim() || !c.password?.trim()) {
        throw new Error("Debes ingresar correo y contraseña para crear la cuenta.");
        }
    }

    const fila = {
        nombre: c.nombre?.trim() || null,
        apellido: c.apellido?.trim() || null,
        telefono: c.telefono?.trim() || null,
        correo: c.email?.trim() || null,
        user_id: userId,
    };

    const { data, error } = await supabase.from("contacto").insert(fila).select("id").single();
    if (error) throw new Error(`Error guardando contacto: ${error.message}`);
    return data.id;
};

const promoverCuentaAnonima = async (correo: string, password: string) => {
    // Mantiene el mismo user_id
    const { error } = await supabase.auth.updateUser({
        email: correo,
        password,
    });
    if (error) throw new Error(`No se pudo crear la cuenta: ${error.message}`);
    // La sesión activa sigue siendo la misma (mismo uid), pero ahora ya no es anónima
};


const insertarPedido = async (usuarioId: string | undefined, contactoId: number | null, datosEnvio: DatosEnvioPedido) => {
    const costoEnvio = calcularCostoEnvio(
        obtenerMetodo(datosEnvio.metodoEnvio),
        parseFechaLocal(datosEnvio.fechaEntrega),
    );
    const {data, error} = await supabase
    .from("pedidos")
    .insert({
        usuario_id: usuarioId,
        fecha_solicitud: new Date().toISOString(),
        contacto_id: contactoId,
        metodo_envio: datosEnvio.metodoEnvio,
        hora_retiro: datosEnvio.horaRetiro ?? null,
        fecha_entrega: datosEnvio.fechaEntrega,
        costo_envio: costoEnvio,
    })
    .select("id").single();

    if(error){
        throw new Error(`Error insertando pedido: ${error.message}`);
    }

    return data!.id;
}


const insertarItemsPedido = async (
    pedidoID: number,
    itemsCarrito: CarritoItem[],
    precios: Map<number, number>
) => {
    const filas = itemsCarrito.map((item) => {
        if (item.tipo_formulario !== "navidad") {
            return { pedido_id: pedidoID, producto_id: item.producto_id, subtotal: 0 };
        }
        const precio = precios.get(item.producto_id);
        if (precio === undefined) throw new Error(`Sin precio para el producto ${item.producto_id}`);
        return {
            pedido_id: pedidoID,
            producto_id: item.producto_id,
            subtotal: unidadesSeleccionadas(item) * precio,
        };
    });
    const {data, error} = await supabase
    .from("items_pedido")
    .insert(filas)
    .select("id")

    if(error){
        console.error("Error insertando items:", error.message);
    }

    return(data)?.map((item) => item.id);
};


const insertarFormulario = async (itemsCarrito: CarritoItem[], idsItemsPedido: number[]| undefined) => {

    const filasTortas = itemsCarrito
    .map((item, index) => ({item, item_pedido_id: idsItemsPedido?.[index]}))
    .filter(({item, item_pedido_id}) => item!.tipo_formulario === "torta" && !!item_pedido_id)
    .map(({item, item_pedido_id})=>({
    item_pedido_id,
    tamano_id: item.tamano_id, 
    sabor_id: item.sabor_id, 
    ruta_imagen_referencia: item.ruta_imagen_referencia, 
    detalle: item.detalle,
    agregar_nombre_edad: item.agregaNombreEdad,
    }));

    const filasGalletas = itemsCarrito
    .map((item, index) => ({item, item_pedido_id: idsItemsPedido?.[index]}))
    .filter(({item, item_pedido_id}) => item!.tipo_formulario == "galletas" && !!item_pedido_id)
    .map(({item, item_pedido_id})=>({
    item_pedido_id,
    cantidad: item.cantidad,
    ruta_imagen_referencia: item.ruta_imagen_referencia, 
    detalle: item.detalle

    }));

    const filasMiniCakes = itemsCarrito
    .map((item, index) => ({item, item_pedido_id: idsItemsPedido?.[index]}))
    .filter(({item, item_pedido_id}) => item!.tipo_formulario === "minicake" && !!item_pedido_id)
    .map(({item, item_pedido_id}) => ({
        item_pedido_id,
        sabor_id: item.sabor_id,
        ruta_imagen_referencia: item.ruta_imagen_referencia,
        detalle: item.detalle
    }));

    const filasNavidad = itemsCarrito
    .map((item, index) => ({ item, item_pedido_id: idsItemsPedido?.[index] }))
    .filter(({ item, item_pedido_id }) => item.tipo_formulario === "navidad" && !!item_pedido_id)
    .map(({ item, item_pedido_id }) => ({
        item_pedido_id,
        cantidad: unidadesSeleccionadas(item),
        selecciones: item.selecciones,
        detalle: item.detalle,
    }));

const { error: errorTortas } = await supabase.from("formulario_torta").insert(filasTortas);
const { error: errorGalletas } = await supabase.from("formulario_galletas").insert(filasGalletas);
const { error: errorMiniCakes } = await supabase.from("formulario_minicake").insert(filasMiniCakes);

if (filasNavidad.length) {
    const { error } = await supabase.from("formulario_navidad").insert(filasNavidad);
    if (error) throw new Error(`Error guardando formulario navidad: ${error.message}`);
}

    if(errorTortas){
        console.error("Error insertando items al formulario tortas:", errorTortas?.message);
    }

    if(errorGalletas){
        console.error("Error insertando items al formulario galletas:", errorGalletas?.message);
    }

    if(errorMiniCakes){
        console.error("Error insertando items al formulario minicakes:", errorMiniCakes?.message);
    }
}

async function asegurarPerfil(userId: string | undefined) {

    const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId }, { onConflict: "id" });
    if (error) throw new Error(`No se pudo asegurar perfil: ${error.message}, ${error.details}`);
}

const obtenerPreciosBase = async (productoIds: number[]) => {
    const { data, error } = await supabase
        .from("productos")
        .select("id, precio_base")
        .in("id", productoIds);
    if (error) throw new Error(`No se pudieron obtener los precios: ${error.message}`);
    return new Map<number, number>((data ?? []).map((p) => [p.id, p.precio_base]));
};

const unidadesSeleccionadas = (item: CarritoItem) =>
    (item.selecciones ?? []).reduce((suma, s) => suma + s.cantidad, 0);


const insertarDetalleEntrega = async (pedidoId: number, datos: DatosEntregaDelivery) => {
    const { error } = await supabase.from("pedido_delivery_detalle").insert({
        pedido_id: pedidoId,
        direccion: datos.direccion,
        comuna: datos.comuna,
        calle_referencia: datos.calleReferencia?.trim() || null,
        depto_o_casa: datos.deptoOCasa,
        numero_departamento: datos.numeroDepto,
        observacion: datos.observacion?.trim() || null,
        recibe_pedido_titular: datos.recibePedidoTitular,
        receptor_nombre: datos.recibePedidoTitular ? null : datos.receptorNombre,
        receptor_apellido: datos.recibePedidoTitular ? null : datos.receptorApellido,
        receptor_telefono: datos.recibePedidoTitular ? null : datos.receptorTelefono,
    });

    if (error) {
        console.error("Error insertando detalle de entrega:", error.message);
    }
};

export async function generaSolicitud (itemsCarrito: CarritoItem[], contacto: datosFormContacto | undefined, datosEnvio: DatosEnvioPedido, datosEntrega?: DatosEntregaDelivery,) {
    const usuarioID = await obtenerUsuario();
    let contactoId: number | null = null;

    if (await esAnonimo()) {
        await asegurarPerfil(usuarioID);
        if (contacto) {
            contactoId = await guardarContacto(usuarioID, contacto);
            if (contacto.crearCuenta) {
                await promoverCuentaAnonima(contacto.email!, contacto.password!);
            }
        }
    }
    
    const idsNavidad = [...new Set(itemsCarrito.filter(i => i.tipo_formulario === "navidad").map(i => i.producto_id))];
    const precios = idsNavidad.length ? await obtenerPreciosBase(idsNavidad) : new Map<number, number>();


    const pedidoID = await insertarPedido(usuarioID, contactoId, datosEnvio);
    const idsItems = await insertarItemsPedido(pedidoID, itemsCarrito, precios);
    await insertarFormulario(itemsCarrito, idsItems);

        if (datosEntrega) {
        await insertarDetalleEntrega(pedidoID, datosEntrega);
    }

    supabase.functions.invoke("notificar-telegram", {
        body: { pedidoId: pedidoID },
    }).catch((e) => console.warn("No se pudo notificar por Telegram:", e?.message));

    return pedidoID;
}


