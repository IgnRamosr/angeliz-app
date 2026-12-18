//Funciones para crear o actualizar el perfil y traer el rol de este


import { supabase } from "../supabase/supabaseClient"
import type {ProfileData} from "../assets/types-interfaces/interfaces"
import type { Rol } from "../assets/types-interfaces/types"
import { useEffect, useRef, useState } from "react"

// useUserProfile.ts
export const useUserProfile = () => {
    const crearOActualizarPerfil = async (perfil: ProfileData) => {
        const { error } = await supabase
        .from("profiles")
        .upsert(perfil, { onConflict: "id" });

        return { error };
    };

    return { crearOActualizarPerfil };
};


export const useUserRole = () => {
    const [rol, setRol] = useState<Rol>(null);
    const [cargando, setCargando] = useState(true);
    const userIdRef = useRef<string | null>(null);

    useEffect(() => {
        const cargarRol = async (userId: string | null) => {
            if (!userId) {
                setRol(null);
                setCargando(false);
                return;
            }

            try {
                const { data, error } = await supabase
                    .from("profiles")
                    .select("tipo")
                    .eq("id", userId)
                    .single();

                // Si falla la red, no pisamos el rol que ya teníamos
                if (!error) setRol((data?.tipo as Rol) ?? null);
            } finally {
                setCargando(false);
            }
        };

        // Carga inicial (getSession lee local, no hace request)
        supabase.auth.getSession().then(({ data: { session } }) => {
            userIdRef.current = session?.user?.id ?? null;
            cargarRol(userIdRef.current);
        });

        const { data } = supabase.auth.onAuthStateChange((event, session) => {
            if (event === "SIGNED_OUT") {
                userIdRef.current = null;
                setRol(null);
                setCargando(false);
                return;
            }

            if (event === "SIGNED_IN") {
                const nuevoId = session?.user?.id ?? null;

                // Mismo usuario (volviste a la pestaña): no hacer nada
                if (nuevoId === userIdRef.current) return;

                // Usuario distinto (login, anónimo → registrado, etc.)
                userIdRef.current = nuevoId;
                setCargando(true);
                setTimeout(() => cargarRol(nuevoId), 0);
            }
        });

        return () => data.subscription.unsubscribe();
    }, []);

    const esAdmin = rol === "admin";
    return { rol, esAdmin, cargando };
};