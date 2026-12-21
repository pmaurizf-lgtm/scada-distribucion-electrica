export type SectionId = "principal" | "motor" | "conversion" | "recursos" | "patillaje" | "formulario" | "favoritos"

export type CatalogItem = {
  id: string
  title: string
  kind: "existing" | "calc" | "ref" | "formula"
  notice?: string
  lines?: string[]
}

const TABLE = "No hay una tabla citada cargada. El formulario se muestra y no se inventan valores."
const PINS = "El patillaje no está cargado: no hay una fuente citada en este proyecto y no se copian tablas de la app de origen."
const REF = "Referencia sin tabla numérica cargada. No se copian tablas de la app de origen."

export const PRINCIPAL: CatalogItem[] = [
  { id: "sizing", title: "Dimensionamiento de conductores", kind: "existing" },
  { id: "coord", title: "Dimensionamiento de conductores y coordinación del dispositivo de protección", kind: "existing" },
  { id: "drop", title: "Cálculo de caída de tensión", kind: "existing" },
  { id: "current", title: "Cálculo de la corriente", kind: "existing" },
  { id: "voltage", title: "Cálculo de la tensión", kind: "existing" },
  { id: "active", title: "Cálculo de la potencia activa", kind: "existing" },
  { id: "apparent", title: "Cálculo de la potencia aparente", kind: "existing" },
  { id: "reactive", title: "Cálculo de la potencia reactiva", kind: "existing" },
  { id: "pf", title: "Cálculo del factor de potencia", kind: "existing" },
  { id: "resistance", title: "Cálculo de la resistencia", kind: "existing" },
  { id: "impedance", title: "Cálculo de la impedancia", kind: "existing" },
  { id: "lmax", title: "Longitud máxima del cable (ΔV)", kind: "existing" },
  { id: "lisc", title: "Longitud máxima del cable (Isc)", kind: "existing" },
  { id: "insulated", title: "Capacidad de corriente de conductores aislados", kind: "existing" },
  { id: "mineral", title: "Conductores desnudos o de aislamiento mineral", kind: "existing" },
  { id: "bus", title: "Capacidad de corriente de barras colectoras", kind: "calc" },
  { id: "tray", title: "Dimensionamiento de conductos y bandejas", kind: "ref", notice: "No hay fórmula transcrita ni tabla de llenado citada. No se inventa la sección del conducto." },
  { id: "devices", title: "Dimensionamiento de dispositivos de protección", kind: "calc" },
  { id: "scable", title: "Protección de cables contra cortocircuitos", kind: "calc" },
  { id: "k2s2", title: "Energía específica admisible del cable (K²S²)", kind: "calc" },
  { id: "ib", title: "Corriente de empleo", kind: "calc" },
  { id: "reactance", title: "Reactancia", kind: "calc" },
  { id: "zrx", title: "Impedancia a partir de R y X", kind: "calc" },
  { id: "pfc", title: "Corrección del factor de potencia", kind: "calc" },
  { id: "trqc", title: "Corrección en transformadores MT/BT", kind: "calc" },
  { id: "capu", title: "Potencia del condensador a otra tensión", kind: "calc" },
  { id: "earth", title: "Puesta a tierra y diferencial", kind: "calc" },
  { id: "scp", title: "Cortocircuito en un punto", kind: "calc" },
  { id: "sct", title: "Cortocircuito con subestación", kind: "calc" },
  { id: "scmin", title: "Cortocircuito mínimo", kind: "calc" },
  { id: "rxz", title: "Resistencia, reactancia e impedancia del cable", kind: "calc" },
  { id: "ctemp", title: "Temperatura del cable", kind: "calc" },
  { id: "loss", title: "Pérdidas de potencia en cables", kind: "calc" },
  { id: "neut", title: "Corriente del neutro", kind: "calc" },
  { id: "dist", title: "Caída con cargas distribuidas", kind: "calc" },
  { id: "rcode", title: "Código de colores de resistencias", kind: "ref", notice: TABLE },
  { id: "smd", title: "Código SMD", kind: "ref", notice: TABLE },
  { id: "ccode", title: "Código de condensadores", kind: "ref", notice: TABLE },
  { id: "lcode", title: "Código de colores de inductores", kind: "ref", notice: TABLE },
  { id: "fuses", title: "Fusibles", kind: "ref", notice: TABLE },
  { id: "sumr", title: "Suma de resistencias", kind: "calc" },
  { id: "sumc", title: "Suma de condensadores", kind: "calc" },
  { id: "reson", title: "Frecuencia de resonancia", kind: "calc" },
  { id: "vdiv", title: "Divisor de tensión", kind: "calc" },
  { id: "idiv", title: "Divisor de corriente", kind: "calc" },
  { id: "zener", title: "Diodo Zener", kind: "calc" },
  { id: "rdrop", title: "Resistencia para reducir tensión", kind: "calc" },
  { id: "led", title: "Resistencia para LED", kind: "calc" },
  { id: "batt", title: "Duración de la batería", kind: "calc" },
  { id: "xfmr", title: "Devanado del transformador", kind: "calc" },
  { id: "ant", title: "Longitud de la antena", kind: "calc" },
  { id: "cctv", title: "CCTV", kind: "ref", notice: "No hay fórmula transcrita de CCTV. No se inventa el cálculo." },
  { id: "sensor", title: "Sensores de temperatura", kind: "calc" },
  { id: "analog", title: "Señales analógicas", kind: "ref", notice: "No hay fórmula transcrita de señales analógicas. No se inventa el cálculo." },
  { id: "joule", title: "Efecto Joule", kind: "calc" },
  { id: "spd", title: "Riesgo de sobretensiones", kind: "calc" },
  { id: "emerg", title: "Alumbrado de emergencia", kind: "ref", notice: "No hay fórmula transcrita de alumbrado de emergencia. No se inventa el cálculo." },
]

export const MOTOR: CatalogItem[] = [
  { id: "mi", title: "Corriente del motor", kind: "calc" },
  { id: "mp", title: "Potencia del motor", kind: "calc" },
  { id: "mu", title: "Tensión del motor", kind: "calc" },
  { id: "mpf", title: "Factor de potencia del motor", kind: "calc" },
  { id: "meta", title: "Rendimiento del motor", kind: "calc" },
  { id: "m31", title: "Motor trifásico a monofásico", kind: "calc" },
  { id: "mrun", title: "Condensador de marcha para motor monofásico", kind: "calc" },
  { id: "mspd", title: "Velocidad del motor", kind: "calc" },
  { id: "mslip", title: "Deslizamiento del motor", kind: "calc" },
  { id: "mtq", title: "Potencia / par máximo", kind: "calc" },
  { id: "mnec", title: "Corriente a plena carga del motor (NEC)", kind: "ref", notice: "La corriente a plena carga NEC sale de una tabla. No hay celdas citadas cargadas y no se inventan amperios." },
  { id: "m6", title: "Esquema de conexión de motor trifásico (6 bornes)", kind: "ref", notice: REF },
  { id: "m9", title: "Esquema de conexión de motor trifásico (9 bornes)", kind: "ref", notice: REF },
  { id: "m12", title: "Esquema de conexión de motor trifásico (12 bornes)", kind: "ref", notice: REF },
  { id: "mconn", title: "Conexiones del motor", kind: "ref", notice: REF },
  { id: "mmark", title: "Marcado de bornes del motor", kind: "ref", notice: REF },
  { id: "mins", title: "Clase de aislamiento del motor", kind: "ref", notice: REF },
]

export const CONVERSION: CatalogItem[] = [
  { id: "yd", title: "Conversión triángulo-estrella", kind: "calc" },
  { id: "cpow", title: "Conversión de potencia", kind: "calc" },
  { id: "awgt", title: "Tabla de conversión AWG", kind: "ref", lines: ["La tabla usa las secciones AWG ya cargadas en esta app, en mm²."] },
  { id: "swg", title: "Tabla de conversión SWG", kind: "ref", notice: "No hay una tabla SWG citada. No se inventan diámetros." },
  { id: "imp", title: "Comparación de secciones imperial / métrico", kind: "ref", lines: ["Compara el AWG ya cargado con su sección en mm². SWG no está cargado."] },
  { id: "csec", title: "Conversión de sección de conductor", kind: "calc" },
  { id: "clen", title: "Conversión de longitud", kind: "calc" },
  { id: "crms", title: "Conversión de tensión (eficaz y pico)", kind: "calc" },
  { id: "ctrig", title: "Conversión sin/cos/tan/φ", kind: "calc" },
  { id: "cene", title: "Conversión de energía", kind: "calc" },
  { id: "ctemp", title: "Conversión de temperatura", kind: "calc" },
  { id: "cpre", title: "Conversión de presión", kind: "calc" },
  { id: "cah", title: "Conversión Ah - kWh", kind: "calc" },
  { id: "cvar", title: "Conversión var / µF", kind: "calc" },
  { id: "cgau", title: "Conversión Gauss - Tesla", kind: "calc" },
  { id: "crpm", title: "Conversión RPM - rad/s - m/s", kind: "calc" },
  { id: "cang", title: "Conversión de frecuencia / velocidad angular", kind: "calc" },
  { id: "ctor", title: "Conversión de par", kind: "calc" },
  { id: "cbyt", title: "Conversión de bytes", kind: "calc" },
  { id: "cdeg", title: "Conversión de ángulo", kind: "calc" },
  { id: "cvolt", title: "Conversión de tensión", kind: "calc" },
  { id: "camp", title: "Conversión de corriente", kind: "calc" },
  { id: "cres", title: "Conversión de resistencia", kind: "calc" },
]

export const RESOURCES: CatalogItem[] = [
  { id: "rfuse", title: "Marcado de fusibles y categorías de aplicación", kind: "ref", notice: TABLE },
  { id: "rul", title: "Clase de fusibles UL/CSA", kind: "ref", notice: TABLE },
  { id: "rval", title: "Valores normalizados de resistencias", kind: "ref", notice: TABLE },
  { id: "rcurve", title: "Curvas de disparo", kind: "ref", lines: ["En la longitud máxima por Isc esta app usa, si no se escribe Ia: curva B = 5 In, C = 10 In, D = 20 In.", "No es la tabla completa de una curva de disparo."] },
  { id: "rx", title: "Tabla de reactancia de cables", kind: "ref", notice: TABLE },
  { id: "rrho", title: "Tabla de resistividad y conductividad", kind: "ref", lines: ["Cobre a 20 °C: conductividad 56 m/(Ω·mm²), resistividad 1/56 Ω·mm²/m.", "Aluminio a 20 °C: conductividad 35 m/(Ω·mm²), resistividad 1/35 Ω·mm²/m.", "Son los valores que ya usa esta app."] },
  { id: "rdrop", title: "Tabla de caída de tensión unitaria", kind: "ref", notice: "La tabla de caída unitaria no se copia. La caída se calcula en Principal con R y X." },
  { id: "rdim", title: "Dimensiones y peso de los cables", kind: "ref", notice: TABLE },
  { id: "rsys", title: "Sistemas de distribución TT, TN, IT", kind: "ref", lines: ["TT: neutro a tierra en el origen y masas a una tierra local.", "TN: masas unidas al neutro o al conductor de protección del origen.", "IT: origen aislado o puesto a tierra por impedancia; masas a tierra."] },
  { id: "rip", title: "Grados de protección IP/IK/NEMA", kind: "ref", notice: TABLE },
  { id: "ratex", title: "Marcado ATEX", kind: "ref", notice: TABLE },
  { id: "rcls", title: "Clases de protección de aparatos", kind: "ref", notice: TABLE },
  { id: "rcctv", title: "Resoluciones CCTV", kind: "ref", notice: TABLE },
  { id: "rtc", title: "Códigos de colores y datos de termopares", kind: "ref", notice: "Los coeficientes de termopar no están transcritos. No se inventa la tabla." },
  { id: "ransi", title: "Números de dispositivo estándar ANSI", kind: "ref", notice: TABLE },
  { id: "racr", title: "Acrónimos de dispositivos", kind: "ref", notice: REF },
  { id: "rsym", title: "Símbolos eléctricos", kind: "ref", notice: REF },
  { id: "rworld", title: "Electricidad alrededor del mundo", kind: "ref", notice: TABLE },
  { id: "rsock", title: "Tipos de enchufes y tomas", kind: "ref", notice: REF },
  { id: "r60320", title: "Conectores IEC 60320", kind: "ref", notice: REF },
  { id: "r60309", title: "Tomas C-Form IEC 60309", kind: "ref", notice: REF },
  { id: "rnema", title: "Conectores NEMA", kind: "ref", notice: REF },
  { id: "rev", title: "Conectores de recarga para vehículos eléctricos", kind: "ref", notice: REF },
  { id: "rcol", title: "Códigos de color de cableado", kind: "ref", notice: TABLE },
  { id: "rsi", title: "Prefijos del SI", kind: "ref", lines: ["T 10^12, G 10^9, M 10^6, k 10^3, m 10^-3, µ 10^-6, n 10^-9, p 10^-12."] },
  { id: "runit", title: "Unidades de medida", kind: "ref", lines: ["Las conversiones de esta app están en la pestaña Conversión."] },
  { id: "rpipe", title: "Diámetros de tubería", kind: "ref", notice: "No hay una tabla de tubería citada. No se elige tubería ni se inventan diámetros." },
]

export const PINOUTS: CatalogItem[] = [
  "Cables ethernet (RJ-45)",
  "Patillaje Ethernet con PoE",
  "RJ-9, 11, 14, 25, 48",
  "Patillaje SCART",
  "Patillaje USB",
  "Patillaje HDMI",
  "Patillaje VGA",
  "Patillaje DVI",
  "Patillaje RS-232",
  "Patillaje FireWire (IEEE1394)",
  "Patillaje Molex",
  "Patillaje SATA",
  "Patillaje Apple Lightning",
  "Patillaje Apple Dock Connector",
  "Patillaje DisplayPort",
  "Patillaje PS/2",
  "Código de colores de fibra óptica",
  "Patillaje LED",
  "Patillaje Raspberry Pi",
  "Patillaje ISO 10487 (Audio autos)",
  "Patillaje OBD II",
  "Patillaje XLR (Audio/DMX)",
  "Patillaje MIDI",
  "Patillaje Jack",
  "Código de colores RCA",
  "Patillaje Thunderbolt",
  "Patillaje SD Card",
  "Patillaje de tarjeta SIM",
  "Patillaje pantalla LCD 16x2",
  "Patillaje IO-Link",
].map((title, index) => ({ id: `pin${index + 1}`, title, kind: "ref" as const, notice: PINS }))

export function itemsFor(section: SectionId): CatalogItem[] {
  if (section === "principal") return PRINCIPAL
  if (section === "motor") return MOTOR
  if (section === "conversion") return CONVERSION
  if (section === "recursos") return RESOURCES
  if (section === "patillaje") return PINOUTS
  return []
}

export function findItem(section: SectionId, id: string): CatalogItem | undefined {
  return itemsFor(section).find((item) => item.id === id)
}
