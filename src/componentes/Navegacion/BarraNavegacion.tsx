import { useState } from "react";
import useUserSession from "../../hooks/useUserSession"
import { BarraLateral } from "./BarraLateral";
import { BotonBarraLateral } from "../Navegacion/BotonBarraLateral";
import { BotonCarritoDeCompras } from "../Navegacion/BotonCarrito";
import { LinksBarraNavegacion } from "../Navegacion/LinksBarraNavegacion";
import { InputsBusqueda, InputsBusquedaMovil } from "./InputsBusqueda";
import { useNavigate } from "react-router-dom";
import { GuirnaldaLuces } from "./GuirnaldaLuces"
import { esTemporadaNavidena, FECHA_LIMITE_PEDIDOS } from "../../utils/temaNavidad"
const logo = new URL('../../assets/imagenes/logo.png', import.meta.url).href

export const BarraNavegacion = () => {

    const sesion = useUserSession();

    const [abrir, setAbrir] = useState(false);

    const cerrar = () => setAbrir((o: boolean) => !o);

    const redirigir = useNavigate();

    const navidad = esTemporadaNavidena();

return (
  <>
    {navidad && (
      <div className="bg-[#1f4a38] text-[#f3e6d3] text-center text-sm font-bold px-4 py-2">
        Pedidos navideños hasta el {FECHA_LIMITE_PEDIDOS} · Cupos limitados
      </div>
    )}
    <header className="bg-[#fff0f5] max-sm:h-40 sm:h-40  lg:h-26 w-full  flex flex-wrap items-center ">
      {/*LINKS DE NAVEGACIÓN*/}
      <nav className="max-sm:hidden sm:hidden lg:flex lg:flex-1 lg:justify-start lg:ml-8 xl:ml-16 lg:text-sm xl:text-lg">
        <LinksBarraNavegacion sesion={sesion} columna={false} cerrarAlClickearItem={function (): void {} } />
      </nav>

      {/*BOTÓN BARRA LATERAL*/}

      <nav className="max-sm:ml-8 sm:ml-10 max-lg:flex max-lg:flex-1 max-lg:justify-start">
        <BotonBarraLateral estado={abrir} cambiarEstado={cerrar}></BotonBarraLateral>
      </nav>

      {/*BARRA LATERAL*/}

      <BarraLateral estado={abrir} cambiarEstado={cerrar}></BarraLateral>

      {/*LOGO ANGELIZ*/}

      <div className="flex-none" onClick={() => {redirigir("/")}}>
        <img
          src={logo}
          alt="Logo Angeliz"
          className="max-sm:w-52 sm:w-64 lg:w-55 object-contain hover:cursor-pointer"
        />
      </div>

      {/*BOTÓN CARRITO DE COMPRAS MÓVIL, EL WEB SE ENCUENTRA DENTRO DEL COMPONENTE INPUTBUSQUEDA*/}

      <div className="max-sm:mr-8 sm:mr-10 max-lg:flex max-lg:flex-1 max-lg:justify-end lg:hidden">
        <BotonCarritoDeCompras/>
      </div>


      {/*INPUTS DE BUSQUEDA WEB Y MOVIL*/}

      <InputsBusqueda/>

      <InputsBusquedaMovil/>

    </header>

    {navidad && <GuirnaldaLuces />}
  </>
)
}
