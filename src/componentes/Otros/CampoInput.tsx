
import type {InputCampo} from "../../assets/types-interfaces/types"
import { esTemporadaNavidena } from "../../utils/temaNavidad"


const baseInput = "bg-[#FDDEE8] border outline-none text-sm rounded-full block w-full p-2.5"
const coloresNormales = "border-gray-300 focus:ring-[#C9A742] focus:border-[#C9A742]"
const coloresNavidad = "border-[#C9A742] focus:ring-2 focus:ring-[#1f4a38] focus:border-[#1f4a38]"
const coloresError = "border-red-500 focus:ring-red-400 focus:border-red-500"

export const CampoInput = ({label, type, id, value, onChange, error, min, max}: InputCampo) => {

    const navidad = esTemporadaNavidena();

    return (
        <div className="flex flex-col gap-5 w-full max-w-screen">
        <label className="block mb-2 text-lg font-medium text-[#C9A742]">{label}</label>
        <input 
            id={id}
            type={type}
            onChange={onChange}
            placeholder={`Ingresa tu ${label.toLowerCase()}`}
            value={value}
            minLength={min}
            maxLength={max}
            className={`${baseInput} ${error ? coloresError : navidad ? coloresNavidad : coloresNormales}`}/>
            {error && <p className="text-red-500 text-xs flex">{error}</p>}
        </div>
    )
}
