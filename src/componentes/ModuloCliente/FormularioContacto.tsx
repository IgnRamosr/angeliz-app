    import {
    useState,
    useEffect,
    type ChangeEvent,
    useImperativeHandle,
    forwardRef,
    } from "react";
    import {
    separarNombre,
    type DatosWhatsapp,
    } from "../../utils/parsearMensajeWhatsapp";
    import { User, Mail, Phone, Lock, UserPlus } from "lucide-react";
    import type { datosFormContacto } from "../../assets/types-interfaces/interfaces";
    import { esTemporadaNavidena } from "../../utils/temaNavidad";

    interface FormErrors {
    [key: string]: string;
    }

    export interface FormularioContactoRef {
    getdatosFormContacto: () => datosFormContacto | null;
    validateForm: () => boolean;
    }

    interface FormularioContactoProps {
    valoresIniciales?: DatosWhatsapp | null;
    }

    export const FormularioContacto = forwardRef<
    FormularioContactoRef,
    FormularioContactoProps
    >(({ valoresIniciales }, ref) => {
    const [datosFormContacto, setdatosFormContacto] = useState<datosFormContacto>(
        {
        nombre: "",
        apellido: "",
        telefono: "",
        email: "",
        crearCuenta: false,
        password: "",
        },
    );

    const navidad = esTemporadaNavidena();

    const claseInput = (error?: string) =>
        `w-full pl-10 pr-4 border focus:outline-none focus:ring-1 transition-all text-sm ${
        navidad
            ? "py-3 rounded-xl focus:ring-[#6E2424]"
            : "py-2.5 rounded-lg focus:ring-[#C9A742]"
        } ${error ? "border-red-400" : navidad ? "border-[#E5D5DA]" : "border-gray-300"}`;

    const [errors, setErrors] = useState<FormErrors>({});

    useEffect(() => {
        if (!valoresIniciales) return;
        const { nombreCompleto, telefono, email } = valoresIniciales;

        const cambios: Partial<datosFormContacto> = {};
        if (nombreCompleto) Object.assign(cambios, separarNombre(nombreCompleto));
        if (telefono) cambios.telefono = telefono;
        if (email) cambios.email = email;
        if (!Object.keys(cambios).length) return;

        setdatosFormContacto((prev) => ({ ...prev, ...cambios }));
        setErrors((prev) => {
        const sig = { ...prev };
        for (const k of Object.keys(cambios)) delete sig[k];
        return sig;
        });
    }, [valoresIniciales]);

    const handleChange = (
        e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;

        setdatosFormContacto((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
        }));

        if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: "" }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: FormErrors = {};

        if (!datosFormContacto.nombre.trim())
        newErrors.nombre = "El nombre es requerido";
        if (!datosFormContacto.apellido.trim())
        newErrors.apellido = "El apellido es requerido";
        if (!datosFormContacto.telefono.trim())
        newErrors.telefono = "El teléfono es requerido";
        if (!datosFormContacto.email.trim()) {
        newErrors.email = "El correo es requerido";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datosFormContacto.email)) {
        newErrors.email = "Correo electrónico inválido";
        }

        if (datosFormContacto.crearCuenta && !datosFormContacto.password) {
        newErrors.password = "La contraseña es requerida";
        } else if (
        datosFormContacto.crearCuenta &&
        datosFormContacto.password.length < 6
        ) {
        newErrors.password = "La contraseña debe tener al menos 6 caracteres";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Exponer métodos al componente padre mediante ref
    useImperativeHandle(ref, () => ({
        getdatosFormContacto: (): datosFormContacto | null => {
        if (validateForm()) {
            return datosFormContacto;
        }
        return null;
        },
        validateForm,
    }));

    return (
        <div className="bg-white rounded-2xl shadow-md p-4 sm:p-6 mb-6">
        <h3 className="text-lg sm:text-xl font-bold text-gray-800 mb-4">
            Datos de contacto
        </h3>
        <div className="space-y-4">
            {/* Nombre y Apellido */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">
                Nombre *
                </label>
                <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                    type="text"
                    name="nombre"
                    value={datosFormContacto.nombre}
                    onChange={handleChange}
                    className={claseInput(errors.nombre)}
                    placeholder="Ingresa tu nombre"
                />
                </div>
                {errors.nombre && (
                <p className="text-red-500 text-xs mt-1">{errors.nombre}</p>
                )}
            </div>

            <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">
                Apellido *
                </label>
                <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                    type="text"
                    name="apellido"
                    value={datosFormContacto.apellido}
                    onChange={handleChange}
                    className={claseInput(errors.apellido)}
                    placeholder="Ingresa tu apellido"
                />
                </div>
                {errors.apellido && (
                <p className="text-red-500 text-xs mt-1">{errors.apellido}</p>
                )}
            </div>
            </div>

            {/* Teléfono y Email */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">
                Teléfono *
                </label>
                <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                    type="tel"
                    name="telefono"
                    value={datosFormContacto.telefono}
                    onChange={handleChange}
                    className={claseInput(errors.telefono)}
                    placeholder="+56 9 1234 5678"
                />
                </div>
                {errors.telefono && (
                <p className="text-red-500 text-xs mt-1">{errors.telefono}</p>
                )}
            </div>

            <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">
                Correo Electrónico *
                </label>
                <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                    type="email"
                    name="email"
                    value={datosFormContacto.email}
                    onChange={handleChange}
                    className={claseInput(errors.email)}
                    placeholder="tu@email.com"
                />
                </div>
                {errors.email && (
                <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                )}
            </div>
            </div>

            {/* Crear Cuenta Checkbox */}
            <div
            className={`p-4 ${navidad ? "bg-[#FFEFF3] rounded-xl" : "bg-pink-50 rounded-lg"}`}
            >
            <label className="flex items-start cursor-pointer">
                <input
                type="checkbox"
                name="crearCuenta"
                checked={datosFormContacto.crearCuenta}
                onChange={handleChange}
                className="mt-0.5 w-4 h-4 text-[#C9A742] border-gray-300 rounded focus:ring-1 focus:ring-[#C9A742] cursor-pointer"
                />
                <span className="ml-3 flex items-center text-gray-700 text-sm">
                <UserPlus className="w-4 h-4 mr-2 text-[#C9A742]" />
                ¿Deseas crear una cuenta con los datos agregados?
                </span>
            </label>
            </div>

            {/* Campo de Contraseña Condicional */}
            {datosFormContacto.crearCuenta && (
            <div>
                <label className="block text-gray-700 font-medium mb-2 text-sm">
                Contraseña *
                </label>
                <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                    type="password"
                    name="password"
                    value={datosFormContacto.password}
                    onChange={handleChange}
                    className={claseInput(errors.password)}
                    placeholder="Mínimo 6 caracteres"
                />
                </div>
                {errors.password && (
                <p className="text-red-500 text-xs mt-1">{errors.password}</p>
                )}
                <p className="text-gray-500 text-xs mt-2">
                Tu cuenta te permitirá realizar pedidos más rápido en el futuro
                </p>
            </div>
            )}
        </div>
        </div>
    );
    });

    FormularioContacto.displayName = "FormularioContacto";

    export default FormularioContacto;
