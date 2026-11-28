import { Outlet } from "react-router-dom"
import { useEffect } from "react"
import { BarraNavegacion } from "../componentes/Navegacion/BarraNavegacion"
import { supabase } from "../supabase/supabaseClient"
import {esTemporadaNavidena} from "../utils/temaNavidad"
// import { PiePagina } from "../componentes/PiePagina"

export const MenuPrincipal = () => {

  const navidad = esTemporadaNavidena();

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { error } = await supabase
        .from("profiles")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", user.id)

      if (error) console.error("No se pudo actualizar last_seen_at:", error.message)
    })()
  }, [])

  return (
    <div className={`flex flex-col min-h-screen ${navidad ? "fondo-navidad" : ""}`}>
    <BarraNavegacion/>
    <main className="flex-grow">
      <Outlet/>
    </main>
    {/* <PiePagina/> */}
    </div>
  )
}
