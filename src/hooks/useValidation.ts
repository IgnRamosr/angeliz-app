    //Funciones para hacer validaciones en formularios

    import { useState } from "react";
    import type { Validaciones } from "../assets/types-interfaces/types";

    const validacionesBase: Validaciones = {
    nombre: {
        regex: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/,
        mensaje: "Solo letras y espacios entre palabras (máximo 25 caracteres).",
    },
    apellido: {
        regex: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*$/,
        mensaje: "Solo letras y espacios entre palabras (máximo 25 caracteres).",
    },
    telefono: {
        regex: /^56\d{9}$/,
        mensaje: "Ingresa un número chileno válido de 9 dígitos (ej: 9 1234 5678).",
    },
    correo: {
        regex: /^[\w.-]+@[\w.-]+\.[A-Za-z]{2,}$/,
        mensaje: "Correo electrónico inválido",
    },
    contraseña: {
        regex: /^\S{6,}$/,
        mensaje: "La contraseña debe tener al menos 6 caracteres",
    },
    };

    export const useValidation = () => {
    const [errores, setErrores] = useState<{ [key: string]: string }>({});

    const validarCampo = (nombre: string, valor: string) => {
        const regla = validacionesBase[nombre];
        if (!regla) return true;

        const esValido = regla.regex.test(valor);

        setErrores((prev) => ({
        ...prev,
        [nombre]: esValido ? "" : regla.mensaje,
        }));
        return esValido;
    };

    const validarFormularioCompleto = (campos: { [key: string]: string }) => {
        const nuevosErrores: { [key: string]: string } = {};
        let esFormularioValido = true;

        for (const campo in campos) {
        const regla = validacionesBase[campo];

        if (!regla) continue;

        if (!regla.regex.test(campos[campo])) {
            nuevosErrores[campo] = regla.mensaje;
            esFormularioValido = false;
        }
        }
        setErrores(nuevosErrores);
        return esFormularioValido;
    };

    return {
        errores,
        validarCampo,
        validarFormularioCompleto,
    };
    };
