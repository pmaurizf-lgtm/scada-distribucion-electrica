import {
  solveConductorR,
  solveEarth,
  solveK2s2,
  solveLosses,
  solveMaxLength,
  solveNeutral,
  solveScc,
  solveSection,
  solveVdrop,
} from "../calc/cables"
import { solveBattery, solveDivider, solveEnergy, solveReactance, solveResonance } from "../calc/extras"
import { solveMotorElectric, solveMotorMech, solveTransformer } from "../calc/machines"
import {
  solveCapVoltage,
  solveImpedance,
  solveOhm,
  solvePf,
  solvePfc,
  solvePower1,
  solvePower3,
} from "../calc/power"
import { GROUPS, type Field, type Tool, type Values } from "./types"

export { GROUPS }

const system: Field = {
  kind: "segment",
  id: "system",
  label: "Sistema",
  default: "3",
  options: [
    { value: "1", label: "Monofásico" },
    { value: "3", label: "Trifásico" },
  ],
}

const metal: Field = {
  kind: "segment",
  id: "metal",
  label: "Conductor",
  default: "cu",
  options: [
    { value: "cu", label: "Cobre" },
    { value: "al", label: "Aluminio" },
  ],
}

const insul: Field = {
  kind: "segment",
  id: "insul",
  label: "Aislamiento",
  default: "pvc",
  options: [
    { value: "pvc", label: "PVC" },
    { value: "xlpe", label: "XLPE" },
  ],
}

const method: Field = {
  kind: "segment",
  id: "method",
  label: "Instalación de referencia",
  default: "B1",
  options: [
    { value: "B1", label: "Tubo (B1)" },
    { value: "C", label: "Superficie (C)" },
  ],
}

const temp: Field = {
  kind: "number",
  id: "temp",
  label: "Temperatura del conductor",
  unit: "°C",
  default: "70",
  placeholder: "70",
}

const xmode: Field = {
  kind: "segment",
  id: "xmode",
  label: "Reactancia del cable",
  default: "no",
  options: [
    { value: "no", label: "Solo resistencia" },
    { value: "si", label: "Con reactancia" },
  ],
}

const xkm: Field = {
  kind: "number",
  id: "xkm",
  label: "Reactancia",
  unit: "Ω/km",
  default: "0,08",
  placeholder: "0,08",
  hint: "Por fase. 0,08 Ω/km es un valor típico en baja tensión.",
  when: (v) => v.xmode === "si",
}

const cos: Field = {
  kind: "number",
  id: "cos",
  label: "cos φ",
  placeholder: "0,85",
  hint: "También puedes escribir 85 para un 85 %.",
}

function modeOf(v: Values, fallback: string): string {
  return v.mode || fallback
}

export const TOOLS: Tool[] = [
  {
    id: "ohm",
    group: "ley",
    title: "Ley de Ohm",
    blurb: "Tensión, intensidad y resistencia",
    keywords: "ohm voltio amperio U I R",
    kind: "form",
    compute: solveOhm,
    fields: [
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "230" },
      { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "10" },
      { kind: "number", id: "r", label: "Resistencia", unit: "Ω", placeholder: "23" },
    ],
  },
  {
    id: "power1",
    group: "ley",
    title: "Potencia monofásica",
    blurb: "P, Q y S entre fase y neutro",
    keywords: "potencia activa reactiva aparente monofasica vatio",
    kind: "form",
    compute: solvePower1,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Qué quieres calcular",
        default: "pqs",
        options: [
          { value: "pqs", label: "P, Q y S" },
          { value: "i", label: "Intensidad" },
          { value: "u", label: "Tensión" },
          { value: "cos", label: "cos φ" },
        ],
      },
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "230", when: (v) => modeOf(v, "pqs") === "pqs" || modeOf(v, "pqs") === "i" },
      { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "10", when: (v) => modeOf(v, "pqs") === "pqs" || modeOf(v, "pqs") === "u" },
      { kind: "number", id: "p", label: "Potencia activa", unit: "W", placeholder: "2000", when: (v) => modeOf(v, "pqs") !== "pqs" },
      { kind: "number", id: "s", label: "Potencia aparente", unit: "VA", placeholder: "2500", when: (v) => modeOf(v, "pqs") === "cos" },
      { ...cos, when: (v) => modeOf(v, "pqs") !== "cos" },
    ],
  },
  {
    id: "power3",
    group: "ley",
    title: "Potencia trifásica",
    blurb: "P, Q y S con tensión de línea",
    keywords: "trifasica potencia sqrt3 linea",
    kind: "form",
    compute: solvePower3,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Qué quieres calcular",
        default: "pqs",
        options: [
          { value: "pqs", label: "P, Q y S" },
          { value: "i", label: "Intensidad" },
          { value: "u", label: "Tensión" },
          { value: "cos", label: "cos φ" },
        ],
      },
      { kind: "number", id: "u", label: "Tensión de línea", unit: "V", placeholder: "400", when: (v) => modeOf(v, "pqs") === "pqs" || modeOf(v, "pqs") === "i" },
      { kind: "number", id: "i", label: "Intensidad de línea", unit: "A", placeholder: "16", when: (v) => modeOf(v, "pqs") === "pqs" || modeOf(v, "pqs") === "u" },
      { kind: "number", id: "p", label: "Potencia activa", unit: "W", placeholder: "5500", when: (v) => modeOf(v, "pqs") !== "pqs" },
      { kind: "number", id: "s", label: "Potencia aparente", unit: "VA", placeholder: "7000", when: (v) => modeOf(v, "pqs") === "cos" },
      { ...cos, when: (v) => modeOf(v, "pqs") !== "cos" },
    ],
  },
  {
    id: "impedance",
    group: "ley",
    title: "Impedancia",
    blurb: "De R y X, o de Z y el ángulo",
    keywords: "impedancia resistencia reactancia Z",
    kind: "form",
    compute: solveImpedance,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Datos de partida",
        default: "rx",
        options: [
          { value: "rx", label: "R y X" },
          { value: "zphi", label: "Z y φ" },
        ],
      },
      { kind: "number", id: "r", label: "Resistencia", unit: "Ω", placeholder: "0,3", when: (v) => modeOf(v, "rx") === "rx" },
      { kind: "number", id: "x", label: "Reactancia", unit: "Ω", placeholder: "0,08", hint: "Positiva si es inductiva.", when: (v) => modeOf(v, "rx") === "rx" },
      { kind: "number", id: "z", label: "Impedancia", unit: "Ω", placeholder: "0,4", when: (v) => modeOf(v, "rx") === "zphi" },
      { kind: "number", id: "phi", label: "Ángulo φ", unit: "°", placeholder: "30", when: (v) => modeOf(v, "rx") === "zphi" },
    ],
  },
  {
    id: "vdrop",
    group: "cables",
    title: "Caída de tensión",
    blurb: "Voltios y tanto por ciento en la línea",
    keywords: "caida tension voltaje drop cable",
    kind: "form",
    compute: solveVdrop,
    fields: [system, metal, temp, { kind: "number", id: "l", label: "Longitud", unit: "m", placeholder: "30" }, { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "16" }, { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "2,5" }, cos, { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400" }, xmode, xkm],
  },
  {
    id: "section",
    group: "cables",
    title: "Sección de cable",
    blurb: "Por caída de tensión y una Iz orientativa",
    keywords: "seccion cable dimensionar mm2 intensidad admisible",
    kind: "form",
    compute: solveSection,
    fields: [system, metal, insul, method, temp, { kind: "number", id: "l", label: "Longitud", unit: "m", placeholder: "30" }, { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "20" }, cos, { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400" }, { kind: "number", id: "pct", label: "Caída máxima", unit: "%", default: "5", placeholder: "5", hint: "En el REBT suele usarse 3 % en alumbrado y 5 % en el resto." }, xmode, xkm],
  },
  {
    id: "maxlen",
    group: "cables",
    title: "Longitud máxima",
    blurb: "Metros hasta el límite de caída",
    keywords: "longitud maxima cable caida",
    kind: "form",
    compute: solveMaxLength,
    fields: [system, metal, temp, { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "6" }, { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "20" }, cos, { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400" }, { kind: "number", id: "pct", label: "Caída máxima", unit: "%", default: "5", placeholder: "5" }, xmode, xkm],
  },
  {
    id: "conductor-r",
    group: "cables",
    title: "Resistencia del conductor",
    blurb: "Ohmios según metal, sección y temperatura",
    keywords: "resistencia conductor resistividad cobre aluminio",
    kind: "form",
    compute: solveConductorR,
    fields: [
      metal,
      temp,
      { kind: "number", id: "l", label: "Longitud", unit: "m", placeholder: "50" },
      { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "6" },
      {
        kind: "segment",
        id: "loop",
        label: "Recorrido",
        default: "one",
        options: [
          { value: "one", label: "Un conductor" },
          { value: "loop", label: "Ida y vuelta" },
        ],
      },
    ],
  },
  {
    id: "losses",
    group: "cables",
    title: "Pérdidas en el cable",
    blurb: "Efecto Joule, I²R",
    keywords: "perdidas joule calor cable",
    kind: "form",
    compute: solveLosses,
    fields: [system, metal, temp, { kind: "number", id: "l", label: "Longitud", unit: "m", placeholder: "40" }, { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "10" }, { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "30" }, { kind: "number", id: "hours", label: "Tiempo (opcional)", unit: "h", placeholder: "8", hint: "Si lo rellenas, verás la energía perdida." }],
  },
  {
    id: "scc",
    group: "cables",
    title: "Cortocircuito",
    blurb: "Por impedancia, transformador o final de línea",
    keywords: "cortocircuito icc transformador uk impedancia",
    kind: "form",
    compute: solveScc,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Caso",
        default: "z",
        options: [
          { value: "z", label: "Impedancia" },
          { value: "trafo", label: "Transformador" },
          { value: "cable", label: "Final de línea" },
        ],
      },
      { ...system, when: (v) => modeOf(v, "z") !== "cable" },
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400" },
      { kind: "number", id: "z", label: "Impedancia", unit: "Ω", placeholder: "0,05", when: (v) => modeOf(v, "z") === "z" },
      { kind: "number", id: "skva", label: "Potencia", unit: "kVA", placeholder: "400", when: (v) => modeOf(v, "z") === "trafo" },
      { kind: "number", id: "uk", label: "Tensión de cortocircuito", unit: "%", placeholder: "4", when: (v) => modeOf(v, "z") === "trafo" },
      { kind: "number", id: "icc0", label: "Icc aguas arriba", unit: "A", placeholder: "10000", when: (v) => modeOf(v, "z") === "cable" },
      { kind: "number", id: "l", label: "Longitud", unit: "m", placeholder: "25", when: (v) => modeOf(v, "z") === "cable" },
      { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "16", when: (v) => modeOf(v, "z") === "cable" },
      { ...metal, when: (v) => modeOf(v, "z") === "cable" },
      { ...temp, when: (v) => modeOf(v, "z") === "cable" },
      { kind: "number", id: "xkm", label: "Reactancia", unit: "Ω/km", default: "0,08", placeholder: "0,08", when: (v) => modeOf(v, "z") === "cable" },
    ],
  },
  {
    id: "k2s2",
    group: "cables",
    title: "Energía específica K²S²",
    blurb: "Lo que aguanta el cable en un cortocircuito",
    keywords: "k2s2 i2t proteccion cable cortocircuito",
    kind: "form",
    compute: solveK2s2,
    fields: [
      metal,
      insul,
      { kind: "number", id: "s", label: "Sección", unit: "mm²", placeholder: "16" },
      { kind: "number", id: "ifault", label: "Intensidad de defecto (opcional)", unit: "A", placeholder: "2000" },
      { kind: "number", id: "tfault", label: "Tiempo de disparo (opcional)", unit: "s", placeholder: "0,1" },
    ],
  },
  {
    id: "earth",
    group: "cables",
    title: "Tierra y diferencial",
    blurb: "Resistencia de tierra máxima",
    keywords: "puesta a tierra diferencial Ra Idn",
    kind: "form",
    compute: solveEarth,
    fields: [
      {
        kind: "segment",
        id: "ul",
        label: "Tensión de contacto límite",
        default: "50",
        options: [
          { value: "50", label: "50 V" },
          { value: "25", label: "25 V" },
        ],
      },
      { kind: "number", id: "idn", label: "Sensibilidad IΔn", unit: "A", placeholder: "0,03", hint: "30 mA se escribe 0,03." },
      { kind: "number", id: "ra", label: "RA medida (opcional)", unit: "Ω", placeholder: "20" },
    ],
  },
  {
    id: "neutral",
    group: "cables",
    title: "Corriente de neutro",
    blurb: "Desequilibrio de las tres fases",
    keywords: "neutro desequilibrio fases",
    kind: "form",
    compute: solveNeutral,
    fields: [
      { kind: "number", id: "ia", label: "Fase L1", unit: "A", placeholder: "10" },
      { kind: "number", id: "ib", label: "Fase L2", unit: "A", placeholder: "12" },
      { kind: "number", id: "ic", label: "Fase L3", unit: "A", placeholder: "8" },
    ],
  },
  {
    id: "pf",
    group: "fp",
    title: "Factor de potencia",
    blurb: "cos φ, ángulo y reactiva",
    keywords: "factor potencia coseno phi",
    kind: "form",
    compute: solvePf,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Datos de partida",
        default: "ps",
        options: [
          { value: "ps", label: "P y S" },
          { value: "pq", label: "P y Q" },
          { value: "uip", label: "U, I y P" },
        ],
      },
      { ...system, when: (v) => modeOf(v, "ps") === "uip" },
      { kind: "number", id: "p", label: "Potencia activa", unit: "W", placeholder: "5000" },
      { kind: "number", id: "s", label: "Potencia aparente", unit: "VA", placeholder: "6000", when: (v) => modeOf(v, "ps") === "ps" },
      { kind: "number", id: "q", label: "Potencia reactiva", unit: "var", placeholder: "3000", when: (v) => modeOf(v, "ps") === "pq" },
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400", when: (v) => modeOf(v, "ps") === "uip" },
      { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "10", when: (v) => modeOf(v, "ps") === "uip" },
    ],
  },
  {
    id: "pfc",
    group: "fp",
    title: "Corrección del factor de potencia",
    blurb: "kvar y microfaradios de la batería",
    keywords: "condensador kvar rifasamiento bateria",
    kind: "form",
    compute: solvePfc,
    fields: [
      system,
      { kind: "number", id: "p", label: "Potencia activa", unit: "W", placeholder: "10000" },
      { kind: "number", id: "c1", label: "cos φ actual", placeholder: "0,7", hint: "También vale 70." },
      { kind: "number", id: "c2", label: "cos φ deseado", placeholder: "0,95" },
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400" },
      { kind: "number", id: "f", label: "Frecuencia", unit: "Hz", default: "50", placeholder: "50" },
    ],
  },
  {
    id: "cap-voltage",
    group: "fp",
    title: "Condensador a otra tensión",
    blurb: "Los kvar cambian con el cuadrado de U",
    keywords: "condensador tension kvar",
    kind: "form",
    compute: solveCapVoltage,
    fields: [
      { kind: "number", id: "q1", label: "Potencia nominal", unit: "kvar", placeholder: "10" },
      { kind: "number", id: "u1", label: "Tensión nominal", unit: "V", placeholder: "400" },
      { kind: "number", id: "u2", label: "Tensión real", unit: "V", placeholder: "380" },
    ],
  },
  {
    id: "resistors",
    group: "componentes",
    title: "Resistencias serie y paralelo",
    blurb: "Suma de varias resistencias",
    keywords: "serie paralelo resistencias ohm",
    kind: "resistors",
  },
  {
    id: "capacitors",
    group: "componentes",
    title: "Condensadores serie y paralelo",
    blurb: "Suma de capacidades",
    keywords: "condensador serie paralelo microfaradio",
    kind: "capacitors",
  },
  {
    id: "reactance",
    group: "componentes",
    title: "Reactancia",
    blurb: "Bobina y condensador",
    keywords: "reactancia bobina condensador xl xc",
    kind: "form",
    compute: solveReactance,
    fields: [
      { kind: "number", id: "f", label: "Frecuencia", unit: "Hz", default: "50", placeholder: "50" },
      { kind: "number", id: "l", label: "Inductancia (opcional)", unit: "mH", placeholder: "10" },
      { kind: "number", id: "c", label: "Capacidad (opcional)", unit: "µF", placeholder: "20" },
    ],
  },
  {
    id: "resonance",
    group: "componentes",
    title: "Frecuencia de resonancia",
    blurb: "LC: frecuencia, bobina o condensador",
    keywords: "resonancia lc frecuencia",
    kind: "form",
    compute: solveResonance,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Incógnita",
        default: "f",
        options: [
          { value: "f", label: "Frecuencia" },
          { value: "l", label: "Bobina" },
          { value: "c", label: "Condensador" },
        ],
      },
      { kind: "number", id: "f", label: "Frecuencia", unit: "Hz", placeholder: "50", when: (v) => modeOf(v, "f") !== "f" },
      { kind: "number", id: "l", label: "Inductancia", unit: "mH", placeholder: "10", when: (v) => modeOf(v, "f") !== "l" },
      { kind: "number", id: "c", label: "Capacidad", unit: "µF", placeholder: "100", when: (v) => modeOf(v, "f") !== "c" },
    ],
  },
  {
    id: "stardelta",
    group: "componentes",
    title: "Estrella–triángulo",
    blurb: "Conversión de resistencias",
    keywords: "estrella triangulo delta star",
    kind: "stardelta",
  },
  {
    id: "divider",
    group: "componentes",
    title: "Divisores",
    blurb: "Divisor de tensión y de corriente",
    keywords: "divisor tension corriente",
    kind: "form",
    compute: solveDivider,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Tipo",
        default: "v",
        options: [
          { value: "v", label: "Tensión" },
          { value: "i", label: "Corriente" },
        ],
      },
      { kind: "number", id: "u", label: "Tensión de entrada", unit: "V", placeholder: "24", when: (v) => modeOf(v, "v") === "v" },
      { kind: "number", id: "i", label: "Intensidad total", unit: "A", placeholder: "2", when: (v) => modeOf(v, "v") === "i" },
      { kind: "number", id: "r1", label: "R1", unit: "Ω", placeholder: "1000" },
      { kind: "number", id: "r2", label: "R2", unit: "Ω", placeholder: "2000" },
    ],
  },
  {
    id: "transformer",
    group: "maquinas",
    title: "Transformador",
    blurb: "Relación de espiras e intensidades",
    keywords: "transformador primario secundario espiras",
    kind: "form",
    compute: solveTransformer,
    fields: [
      {
        kind: "segment",
        id: "mode",
        label: "Cálculo",
        default: "ratio",
        options: [
          { value: "ratio", label: "Relación" },
          { value: "current", label: "Intensidades" },
        ],
      },
      { ...system, when: (v) => modeOf(v, "ratio") === "current" },
      { kind: "number", id: "u1", label: "Tensión primaria", unit: "V", placeholder: "400" },
      { kind: "number", id: "u2", label: "Tensión secundaria", unit: "V", placeholder: "230" },
      { kind: "number", id: "n1", label: "Espiras primarias (opcional)", unit: "esp", placeholder: "400", when: (v) => modeOf(v, "ratio") === "ratio" },
      { kind: "number", id: "n2", label: "Espiras secundarias (opcional)", unit: "esp", placeholder: "230", when: (v) => modeOf(v, "ratio") === "ratio" },
      { kind: "number", id: "i1", label: "Intensidad primaria (opcional)", unit: "A", placeholder: "10", when: (v) => modeOf(v, "ratio") === "ratio" },
      { kind: "number", id: "s", label: "Potencia", unit: "kVA", placeholder: "100", when: (v) => modeOf(v, "ratio") === "current" },
    ],
  },
  {
    id: "motor-electric",
    group: "maquinas",
    title: "Motor: magnitudes",
    blurb: "Intensidad, potencia, tensión, η y cos φ",
    keywords: "motor corriente rendimiento factor potencia",
    kind: "form",
    compute: solveMotorElectric,
    fields: [
      system,
      {
        kind: "segment",
        id: "mode",
        label: "Incógnita",
        default: "i",
        options: [
          { value: "i", label: "Intensidad" },
          { value: "p", label: "Potencia" },
          { value: "u", label: "Tensión" },
          { value: "eta", label: "Rendimiento" },
          { value: "pf", label: "cos φ" },
        ],
      },
      { kind: "number", id: "p", label: "Potencia útil", unit: "W", placeholder: "5500", hint: "5,5 kW son 5500 W.", when: (v) => modeOf(v, "i") !== "p" },
      { kind: "number", id: "u", label: "Tensión", unit: "V", placeholder: "400", when: (v) => modeOf(v, "i") !== "u" },
      { kind: "number", id: "i", label: "Intensidad", unit: "A", placeholder: "11", when: (v) => modeOf(v, "i") !== "i" },
      { kind: "number", id: "eta", label: "Rendimiento", placeholder: "0,9", hint: "0,9 o 90.", when: (v) => modeOf(v, "i") !== "eta" },
      { ...cos, when: (v) => modeOf(v, "i") !== "pf" },
    ],
  },
  {
    id: "motor-mech",
    group: "maquinas",
    title: "Motor: velocidad y par",
    blurb: "Velocidad síncrona, deslizamiento y par",
    keywords: "motor velocidad deslizamiento par polos rpm",
    kind: "form",
    compute: solveMotorMech,
    fields: [
      { kind: "number", id: "f", label: "Frecuencia", unit: "Hz", default: "50", placeholder: "50" },
      {
        kind: "segment",
        id: "poles",
        label: "Polos",
        default: "4",
        options: [
          { value: "2", label: "2" },
          { value: "4", label: "4" },
          { value: "6", label: "6" },
          { value: "8", label: "8" },
          { value: "10", label: "10" },
          { value: "12", label: "12" },
        ],
      },
      {
        kind: "segment",
        id: "know",
        label: "Dato de velocidad",
        default: "rpm",
        options: [
          { value: "rpm", label: "rpm reales" },
          { value: "slip", label: "Deslizamiento" },
        ],
      },
      { kind: "number", id: "n", label: "Velocidad real", unit: "rpm", placeholder: "1450", when: (v) => (v.know || "rpm") === "rpm" },
      { kind: "number", id: "slip", label: "Deslizamiento", unit: "%", placeholder: "3", when: (v) => v.know === "slip" },
      { kind: "number", id: "p", label: "Potencia (opcional)", unit: "W", placeholder: "5500", hint: "Si la indicas, calcula el par P/ω." },
    ],
  },
  {
    id: "energy",
    group: "energia",
    title: "Energía y consumo",
    blurb: "kWh, julios y coste orientativo",
    keywords: "energia consumo kwh coste factura",
    kind: "form",
    compute: solveEnergy,
    fields: [
      { kind: "number", id: "p", label: "Potencia", unit: "W", placeholder: "2000" },
      { kind: "number", id: "hours", label: "Tiempo de uso", unit: "h", placeholder: "3" },
      { kind: "number", id: "price", label: "Precio (opcional)", unit: "€/kWh", placeholder: "0,15" },
    ],
  },
  {
    id: "battery",
    group: "energia",
    title: "Duración de batería",
    blurb: "Horas a una intensidad constante",
    keywords: "bateria ah autonomia descarga",
    kind: "form",
    compute: solveBattery,
    fields: [
      { kind: "number", id: "ah", label: "Capacidad", unit: "Ah", placeholder: "100" },
      { kind: "number", id: "i", label: "Intensidad de descarga", unit: "A", placeholder: "5" },
      { kind: "number", id: "dod", label: "Profundidad de descarga", unit: "%", default: "80", placeholder: "80" },
    ],
  },
  {
    id: "units",
    group: "unidades",
    title: "Conversión de unidades",
    blurb: "Tensión, corriente, potencia, energía y más",
    keywords: "unidades conversion awg temperatura longitud seccion frecuencia",
    kind: "converter",
  },
]

export function getTool(id: string): Tool | undefined {
  return TOOLS.find((tool) => tool.id === id)
}

export function initialDraft(tool: Tool): Values {
  const draft: Values = {}
  for (const field of tool.fields ?? []) {
    if (field.kind === "segment") draft[field.id] = field.default
    else if (field.default != null) draft[field.id] = field.default
  }
  return draft
}
