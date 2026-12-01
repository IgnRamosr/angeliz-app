    import { useParams } from "react-router-dom";
    import { useProduct } from "../hooks/useProducts";
    import { FormularioTorta } from "../componentes/ModuloCliente/FormulariosTortas";
    import { FormularioGalletas } from "../componentes/ModuloCliente/FormularioGalletas";
    import { CarruselImagenesProducto } from "../componentes/ModuloCliente/CarruselImagenesProducto";
    import { FormularioMiniCake } from "../componentes/ModuloCliente/FormularioMiniCake";

    import { esTemporadaNavidena } from "../utils/temaNavidad";
    import { FormularioNavidad } from "../componentes/ModuloCliente/FormularioNavidad";

    export const ProductoDetalle = () => {
    const { id } = useParams();
    const productoId = Number(id);
    const { producto } = useProduct(productoId);

    const navidad = esTemporadaNavidena();

    return (
        <div
        className={`min-h-screen py-8 px-4 ${navidad ? "" : "bg-gradient-to-br from-pink-50 via-white to-purple-50"}`}
        >
        <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Sección de Imagen y Descripción */}
            <div className="space-y-6">
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <CarruselImagenesProducto
                    imagenes={producto?.imagenes_producto ?? []}
                    nombre={producto?.nombre ?? ""}
                />
                <div
                    className={
                    navidad
                        ? "cinta-navidad px-6 lg:px-8 pb-6 lg:pb-8 pt-9 lg:pt-11"
                        : "p-6 lg:p-8"
                    }
                >
                    <h1
                    className={`text-3xl lg:text-4xl font-bold mb-4 ${navidad ? "text-[#1f4a38]" : "text-gray-800"}`}
                    >
                    {producto?.nombre}
                    </h1>
                    {producto?.precio_base != null && (
                    <p
                        className={`text-2xl font-bold mb-4 ${navidad ? "text-[#b8923a]" : "text-pink-600"}`}
                    >
                        {producto.precio_base} CLP
                    </p>
                    )}
                    <p className="text-gray-600 text-lg leading-relaxed whitespace-pre-line">
                    {producto?.descripcion}
                    </p>
                </div>
                </div>
            </div>

            {/* Sección de Formulario */}
            <div className="lg:sticky lg:top-8 h-fit">
                {producto?.tipo_formulario == "torta" && (
                <FormularioTorta
                    id={productoId}
                    nombre={producto.nombre}
                    imagenes_producto={producto.imagenes_producto}
                    tamano_producto={producto.tamano_producto}
                    sabor_producto={producto.sabor_producto}
                    tipo_formulario={producto.tipo_formulario}
                />
                )}
                {producto?.tipo_formulario == "galletas" && (
                <FormularioGalletas
                    id={productoId}
                    nombre={producto.nombre}
                    imagenes_producto={producto.imagenes_producto}
                    tipo_formulario={producto.tipo_formulario}
                />
                )}
                {producto?.tipo_formulario == "minicake" && (
                <FormularioMiniCake
                    id={productoId}
                    nombre={producto.nombre}
                    imagenes_producto={producto.imagenes_producto}
                    sabor_producto={producto.sabor_producto}
                    tipo_formulario={producto.tipo_formulario}
                />
                )}
                {producto?.tipo_formulario == "navidad" && (
                <FormularioNavidad
                    id={productoId}
                    nombre={producto.nombre}
                    imagenes_producto={producto.imagenes_producto}
                    tipo_formulario={producto.tipo_formulario}
                    precio={producto.precio_base}
                />
                )}
            </div>
            </div>
        </div>
        </div>
    );
    };
