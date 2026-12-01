import { useId } from "react";
import { FaWhatsapp, FaFacebookF, FaInstagram } from "react-icons/fa";
import { SiGmail } from "react-icons/si";
import logo from "../../assets/imagenes/logo.png"; 
import { esTemporadaNavidena } from "../../utils/temaNavidad";


// ---- Datos a completar ----
const WHATSAPP_URL =
  "https://wa.me/56979714970?text=Hola%20Angeliz%2C%20tengo%20una%20duda";
const CORREO = "angelizpasteleria@gmail.com";
const EMAIL_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${CORREO}&su=${encodeURIComponent("Consulta Angeliz")}`;
const INSTAGRAM_URL = "https://www.instagram.com/angeliz.cl/";
const FACEBOOK_URL = "https://www.facebook.com/Angeliz.cl";
const FECHA_LIMITE_NAVIDAD = "24-12-2026";
// ---------------------------

interface FooterProps {
  navidad?: boolean;
}

function Guirnalda() {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className="absolute left-0 right-0 -top-9 w-full -scale-y-100"
      height="36"
      aria-hidden="true"
    >
      <defs>
        <pattern id={id} width="80" height="36" patternUnits="userSpaceOnUse">
          <path
            d="M0 6Q40 30 80 6"
            fill="none"
            stroke="#e3c06f"
            strokeWidth="2"
          />
          <circle cx="20" cy="17" r="5" fill="#b0305e" />
          <circle cx="40" cy="20" r="5" fill="#e3c06f" />
          <circle cx="60" cy="17" r="5" fill="#2f7a56" />
        </pattern>
      </defs>
      <rect width="100%" height="36" fill={`url(#${id})`} />
    </svg>
  );
}

function Mono() {
  return (
    <svg
      className="h-[22px] w-[30px] flex-none"
      viewBox="0 0 56 40"
      aria-hidden="true"
    >
      <path
        d="M28 22L17 38M28 22L39 38"
        stroke="#8a1f47"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M28 22C18 4 2 6 4 18c2 12 20 6 24 4z"
        fill="#b0305e"
        stroke="#8a1f47"
        strokeWidth="1.5"
      />
      <path
        d="M28 22C38 4 54 6 52 18c-2 12-20 6-24 4z"
        fill="#b0305e"
        stroke="#8a1f47"
        strokeWidth="1.5"
      />
      <circle
        cx="28"
        cy="22"
        r="5.5"
        fill="#e3c06f"
        stroke="#8a1f47"
        strokeWidth="1.2"
      />
    </svg>
  );
}

const nieve = {
  backgroundImage:
    "radial-gradient(circle, rgba(255,255,255,.3) 1.5px, transparent 2px), radial-gradient(circle, rgba(255,255,255,.18) 1px, transparent 1.5px)",
  backgroundSize: "46px 46px, 29px 29px",
  backgroundPosition: "0 0, 14px 20px",
};



export default function Footer({ navidad = esTemporadaNavidena() }: FooterProps) {
  const t = navidad
    ? {
        root: "bg-[#1f4a38] text-[#fffaf3] mt-9",
        titulo: "text-[#e3c06f]",
        btnPrimario: "bg-[#fffaf3] text-[#1f4a38]",
        btnSecundario: "border-[#e3c06f] text-[#fffaf3]",
        icono: "bg-[#e3c06f] text-[#1f4a38]",
        barra: "bg-[#173a2b] border-t-2 border-[#b8923a] text-[#f3e6d3]",
      }
    : {
        root: "bg-[#fdecef] text-[#3b1a1f] border-t-2 border-[#e7b9c9]",
        titulo: "text-[#b0305e]",
        btnPrimario: "bg-[#b0305e] text-white",
        btnSecundario: "bg-white border-[#e7b9c9] text-[#b0305e]",
        icono: "bg-[#b0305e] text-white",
        barra: "border-t border-[#e7b9c9] text-[#6e4a55]",
      };

  const btn =
    "inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold transition hover:brightness-95";

  return (
    <footer
      className={`relative font-[Quicksand] ${t.root}`}
      style={navidad ? nieve : undefined}
    >
      {navidad && <Guirnalda />}

      <div className="grid grid-cols-1 gap-8 px-6 pt-10 pb-7 text-center md:grid-cols-3 md:gap-14 md:px-16 md:pt-12 md:text-left">
        {/* Logo */}
        <div>
          <img
            src={logo}
            alt="Logo Angeliz"
            className="mx-auto w-50 object-contain md:mx-0 md:w-57"
          />
          {navidad && (
            <span className="mt-3.5 inline-block rounded-2xl bg-[#e3c06f] px-3.5 py-1 text-sm font-bold text-[#1f4a38]">
              Pedidos navideños hasta el {FECHA_LIMITE_NAVIDAD}
            </span>
          )}
        </div>

        {/* Contacto */}
        <div>
          <h3 className={`mb-1.5 text-[22px] font-bold ${t.titulo}`}>
            ¿Dudas o contacto?
          </h3>
          <p className="mb-4">Escríbenos y te respondemos lo antes posible.</p>
          <div className="flex flex-wrap justify-center gap-3 md:justify-start">
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className={`${btn} ${t.btnPrimario}`}
            >
              <FaWhatsapp size={20} /> WhatsApp
            </a>
            <a
              href={EMAIL_URL}
              target="_blank"
              rel="noreferrer"
              className={`${btn} border-[1.5px] ${t.btnSecundario}`}
            >
              <SiGmail size={18} /> Gmail
            </a>
          </div>
        </div>

        {/* Redes */}
        <div>
          <h3 className={`mb-3 text-[22px] font-bold ${t.titulo}`}>
            No olvides seguirnos en nuestras redes
          </h3>
          <div className="flex justify-center gap-3 md:justify-start">
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className={`flex h-11.5 w-11.5 items-center justify-center rounded-full transition hover:brightness-95 ${t.icono}`}
            >
              <FaInstagram size={24} />
            </a>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className={`flex h-11.5 w-11.5 items-center justify-center rounded-full transition hover:brightness-95 ${t.icono}`}
            >
              <FaFacebookF size={22} />
            </a>
          </div>
        </div>
      </div>

      <div
        className={`flex items-center justify-center gap-2.5 px-6 py-3.5 text-[13px] md:px-16 ${t.barra}`}
      >
        {navidad && <Mono />}
        <span>© 2026 Angeliz.cl · Hecho con cariño</span>
      </div>
    </footer>
  );
}
