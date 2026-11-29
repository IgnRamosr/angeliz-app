import PhoneInput from 'react-phone-input-2'
import type {InputCampoTelefono} from "../../assets/types-interfaces/types"
import { esTemporadaNavidena } from "../../utils/temaNavidad"


const baseInput = "bg-[#FDDEE8] border outline-none text-sm rounded-full block w-full p-2.5"
const coloresNormales = "border-gray-300 focus:ring-[#C9A742] focus:border-[#C9A742]"
const coloresNavidad = "border-[#C9A742] focus:ring-2 focus:ring-[#1f4a38] focus:border-[#1f4a38]"
const coloresError = "border-red-500 focus:ring-red-400 focus:border-red-500"

export const InputTelefono = ({label,value, onChange, error}: InputCampoTelefono) => {

    const navidad = esTemporadaNavidena();

return (
    <>
    <label className={`block mb-2 text-lg font-medium ${navidad ? "text-[#1f4a38]" : "text-[#C9A742]"}`}>{label}</label>
    <PhoneInput specialLabel='' value={value} onChange={(valor) => onChange(valor)} country={'cl'} countryCodeEditable={false} inputProps={{ id: "telefono", name: "telefono", required: true }} containerClass="w-full"
    inputClass={`${baseInput} ${error ? coloresError : navidad ? coloresNavidad : coloresNormales}`}/>
    {error && <p className="text-red-500 text-xs mt-0.5">{error}</p>}
    </>
)
}
