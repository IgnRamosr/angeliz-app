import type { Session } from "@supabase/supabase-js";
import type { Producto, SeleccionOpcion } from "./interfaces"

export type Validaciones ={
    [key: string]: {
        regex: RegExp
        mensaje: string
    }
}

export type InputCampo = {
    label: string
    type: string
    id: string
    value: string
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void,
    error: string
    min?: number
    max?: number
}

export type InputCampoTelefono = {
    label: string
    value: string
    onChange: (nuevoValor: string) => void
    error: string
}

export type Card = {
    id: number;
    nombre: string;
    precio: number;
    imagenURL: string | undefined;
}


export type Rol = "admin" | "cliente" | null;

export type UID = `${string}-${string}-${string}-${string}-${string}`;

export type LinksProps = {sesion: Session | null, columna: boolean, cerrarAlClickearItem: () => void}

export type PropsFormularioTorta  = Pick<Producto,"id" | "nombre" | "tamano_producto" | "sabor_producto" | "tipo_formulario" | "imagenes_producto"> & {imagenDeReferencia?:File};

export type PropsFormularioGalletas = Pick<Producto,"id" | "nombre"  | "tipo_formulario" | "imagenes_producto">

export type PropsFormularioNavidad = Pick<Producto,"id" | "nombre"  | "tipo_formulario">

export type PropsFormularioMiniCake = Pick<Producto, "id" | "nombre" | "sabor_producto" | "tipo_formulario" | "imagenes_producto">;

export type CarritoItem = {uid: UID; user_id?:string; nombre_producto: string;  tamano?:number;  sabor_nombre?: string; ruta_imagen_referencia?: string; detalle?:string; agregaNombreEdad?:boolean;  imagen_url: string; producto_id: number; sabor_id?:number; tamano_id?: number; tipo_formulario:string; cantidad?: number; selecciones?: SeleccionOpcion[]; };

export type DatosEnvioPedido = {metodoEnvio: string; horaRetiro?: string; fechaEntrega: string;};

export type EstadoPedido = "En revisión" | "Contactado" | "Confirmado" | "En camino" | "Entregado" | "Cancelado";

export type PedidoConItems = {id: number; usuario_id: string; fecha_solicitud: string; items_pedido: ItemPedido[], estado: EstadoPedido, metodo_envio?: string | null; hora_retiro?: string | null; fecha_entrega?: string | null; costo_envio?: number | null;  };

export type ItemPedido = { id: number; producto_id: number; nombre:ProductoNombre;  subtotal: number, formulario_torta: FormularioTorta, formulario_galletas: FormularioGalletas, formulario_minicake: FormularioMiniCake, formulario_navidad: FormularioNavidad };

export type ProductoNombre = { nombre: string };

export type Tamano = { tamano: number };    

export type Sabor  = { nombre: string };

export type FormularioTorta = {id: number; item_pedido_id: number; tamano: Tamano; sabor_nombre: Sabor; fecha_entrega: string; agregar_nombre_edad: boolean; metodo_envio: string; ruta_imagen_referencia?:string;};

export type FormularioGalletas = {id: number; item_pedido_id: number; cantidad: number; fecha_entrega: string; ruta_imagen_referencia?:string; metodo_envio: string;};

export type FormularioMiniCake = { id: number; item_pedido_id: number; sabor_nombre: Sabor; fecha_entrega: string; metodo_envio: string; ruta_imagen_referencia?: string; detalle?: string };

export type FormularioNavidad = { id: number; item_pedido_id: number; cantidad: number; fecha_entrega: string; metodo_envio: string; detalle?: string };

export type PedidoResumen = {id: number; usuario_id: string | null; fecha_entrega: string | null; creado_en: string | null; contacto_nombre: string | null; contacto_apellido: string | null; contacto_telefono: string | null; estado: EstadoPedido | null; hora_retiro: string | null, metodo_envio: string | null;};

export type Subcategoria = { id: number; nombre: string, visible: boolean };

export type Grupo = { subcategoria: Subcategoria; productos: Producto[] };

export type DatosEntregaDelivery = { direccion: string; comuna: string; calleReferencia?: string; deptoOCasa: "Departamento" | "Casa"; numeroDepto: string; observacion?: string; recibePedidoTitular: boolean; receptorNombre?: string; receptorApellido?: string; receptorTelefono?: string;};


