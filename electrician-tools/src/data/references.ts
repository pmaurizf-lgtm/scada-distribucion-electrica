export type RefTable = { caption: string; columns: string[]; rows: string[][] }

const SWG: [string, number, number][] = [
  ["7/0", 0.5, 12.7],
  ["6/0", 0.464, 11.786],
  ["5/0", 0.432, 10.973],
  ["4/0", 0.4, 10.16],
  ["3/0", 0.372, 9.449],
  ["2/0", 0.348, 8.839],
  ["1/0", 0.324, 8.236],
  ["1", 0.3, 7.62],
  ["2", 0.276, 7.01],
  ["3", 0.252, 6.401],
  ["4", 0.232, 5.893],
  ["5", 0.212, 5.385],
  ["6", 0.192, 4.877],
  ["7", 0.176, 4.47],
  ["8", 0.16, 4.064],
  ["9", 0.144, 3.658],
  ["10", 0.128, 3.251],
  ["11", 0.116, 2.946],
  ["12", 0.104, 2.642],
  ["13", 0.092, 2.337],
  ["14", 0.08, 2.032],
  ["15", 0.072, 1.829],
  ["16", 0.064, 1.626],
  ["17", 0.056, 1.422],
  ["18", 0.048, 1.219],
  ["19", 0.04, 1.016],
  ["20", 0.036, 0.914],
  ["21", 0.032, 0.813],
  ["22", 0.028, 0.711],
  ["23", 0.024, 0.61],
  ["24", 0.022, 0.559],
  ["25", 0.02, 0.508],
  ["26", 0.018, 0.457],
  ["27", 0.0164, 0.417],
  ["28", 0.0148, 0.376],
  ["29", 0.0136, 0.345],
  ["30", 0.0124, 0.315],
  ["31", 0.0116, 0.295],
  ["32", 0.0108, 0.274],
  ["33", 0.01, 0.254],
  ["34", 0.0092, 0.234],
  ["35", 0.0084, 0.213],
  ["36", 0.0076, 0.193],
  ["37", 0.0068, 0.173],
  ["38", 0.006, 0.152],
  ["39", 0.0052, 0.132],
  ["40", 0.0048, 0.122],
  ["41", 0.0044, 0.112],
  ["42", 0.004, 0.102],
  ["43", 0.0036, 0.091],
  ["44", 0.0032, 0.081],
  ["45", 0.0028, 0.071],
  ["46", 0.0024, 0.061],
  ["47", 0.002, 0.051],
  ["48", 0.0016, 0.041],
  ["49", 0.0012, 0.03],
  ["50", 0.001, 0.025],
]

function swgRows(): string[][] {
  return SWG.map(([label, inch, mm]) => {
    const area = (Math.PI / 4) * mm * mm
    return [label, area.toFixed(4).replace(".", ","), mm.toFixed(4).replace(".", ","), inch.toFixed(4).replace(".", ",")]
  })
}

const E6 = [1.0, 1.5, 2.2, 3.3, 4.7, 6.8]

function eSeries(base: number[]): string[][] {
  const rows: string[][] = []
  for (let decade = 0; decade <= 7; decade += 1) {
    for (const value of base) {
      const ohms = value * 10 ** decade
      if (ohms > 22e6) continue
      const label = ohms >= 1e6 ? `${(ohms / 1e6).toLocaleString("es-ES")} MΩ` : ohms >= 1e3 ? `${(ohms / 1e3).toLocaleString("es-ES")} kΩ` : `${ohms.toLocaleString("es-ES")} Ω`
      rows.push([label])
    }
  }
  return rows
}

export const REFERENCES: Record<string, { notice?: string; lines?: string[]; tables?: RefTable[] }> = {
  swg: {
    lines: ["Diámetros SWG, Engineering ToolBox, serie BS 3737. El área es (π/4) × d² con el mm publicado. 7/0 = 0,5000 in, 12,7000 mm, 126,6769 mm²."],
    tables: [{ caption: "SWG", columns: ["swg", "mm²", "mm", "in"], rows: swgRows() }],
  },
  ctable: {
    notice: "Solo está la fila vista en pantalla. No se inventan las demás.",
    tables: [{ caption: "Códigos de condensadores", columns: ["Capacitancia", "Asia", "Europa", "U.S.A.", "Alemania"], rows: [["0,5 pF", "0.5", "p5", "-", "-"]] }],
  },
  lalpha: {
    notice: "Solo están las filas vistas en pantalla.",
    tables: [{ caption: "Código alfanumérico de inductores", columns: ["nH", "µH", "SAP"], rows: [["1 nH", "-", "1N0"], ["10 nH", "0,01", "10N"]] }],
  },
  fuses: {
    lines: [
      "Marcado visto: F 2.5 H 250V y T 500 L 250V.",
      "Velocidad: FF/FA súper rápido, F rápido, M semi retardado, R/T retardado, RR/TT súper retardado.",
      "Poder de corte: L = 10 In (mín. 35 A), H = 1500 A.",
      "Diazed DI, color rosa: el caso visto dio 2 A, con cotas A 50 mm y B 13,2 mm, E16. No hay tabla de otros colores.",
      "NH tamaño 000: A 79 mm, B 53 mm, C 21 mm. Sin cálculo visto.",
      "Automoción Normal, azul oscuro: el caso visto dio 500 mA. Cotas A 19,1 mm, B 5,1 mm, C 18,5 mm. No hay tabla de otros colores.",
      "4 bandas negras: el caso visto dio 0 A, súper rápido. No hay regla escrita para otras bandas.",
      "Punto rosa: consulta, sin resultado numérico.",
    ],
  },
  m6: {
    lines: [
      "Bloques vistos: un devanado, velocidad única, estrella y triángulo; par constante o variable; potencia constante; dos devanados.",
      "Bornes U/V/W y líneas L1 L2 L3. Los puentes del bloque de dos devanados no se leían con claridad: no se dibujan.",
    ],
  },
  m9: {
    lines: ["Una tensión: baja velocidad en estrella y triángulo, alta velocidad, y dos devanados a baja velocidad.", "Doble tensión, velocidad única: tensión menor y tensión mayor."],
  },
  m12: {
    lines: ["Una polaridad: estrella, doble estrella, triángulo y doble triángulo, bornes U1–W6.", "Doble polaridad: baja y alta velocidad, cada una en triángulo y estrella."],
  },
  mconn: {
    lines: [
      "IEC, 6 bornes, estrella externa: L1→U1, L2→V1, L3→W1, puentes U2 y V2 y W2.",
      "NEMA, 9 bornes, estrella, tensión mayor: L1=1, L2=2, L3=3, puentes 4 y 7, 5 y 8, 6 y 9.",
      "NEMA, 9 bornes, estrella, tensión menor: L1=1 y 7, L2=2 y 8, L3=3 y 9, puentes 4, 5 y 6.",
      "Estrella-triángulo, texto citado del curso PDH E413: en estrella, U2, V2 y W2 quedan unidos; L1, L2 y L3 van a U1, V1 y W1.",
    ],
  },
  mmark: {
    lines: ["La fila vista en Gallina: NEMA 1 → IEC U1, Old IEC U1, Also IEC U. El resto de esa tabla de 12 filas no se copió."],
    tables: [
      {
        caption: "Equivalencia citada, NEMA T e IEC",
        columns: ["NEMA", "IEC"],
        rows: [
          ["T1", "U1"],
          ["T2", "V1"],
          ["T3", "W1"],
          ["T4", "U2"],
          ["T5", "V2"],
          ["T6", "W2"],
        ],
      },
    ],
  },
  mins: {
    lines: ["IEC 60085, resumen público GOBA: Y 90 °C, A 105, E 120, B 130, F 155, H 180, N 200, R 220. 90 °C = 194 °F.", "La pantalla de Gallina mostró Class C como más de 240 °C y más de 464 °F. Los resúmenes actuales de IEC 60085 dicen más de 220 °C. Se dejan las dos lecturas, sin elegir una."],
    tables: [
      {
        caption: "Clase de aislamiento",
        columns: ["Clase", "°C", "°F"],
        rows: [
          ["Y", "90", "194"],
          ["A", "105", "221"],
          ["E", "120", "248"],
          ["B", "130", "266"],
          ["F", "155", "311"],
          ["H", "180", "356"],
          ["N", "200", "392"],
          ["R", "220", "428"],
          ["C (Gallina)", "más de 240", "más de 464"],
        ],
      },
    ],
  },
  rfuse: {
    notice: "Solo está el código visto. No se inventan los demás.",
    tables: [{ caption: "Categorías", columns: ["Código", "Texto"], rows: [["a", "El fusible solo protege contra cortocircuitos; un dispositivo asociado protege contra sobrecargas."]] }],
  },
  rul: {
    notice: "Solo está la clase vista.",
    tables: [{ caption: "UL/CSA", columns: ["Clase", "Tensión", "Corriente", "Poder de corte"], rows: [["L", "600 V AC/DC", "601–6000 A", "AC 200 kA; DC 50, 100, 200 kA"]] }],
  },
  rval: {
    lines: ["Serie E6: 1,0 · 1,5 · 2,2 · 3,3 · 4,7 · 6,8, por décadas, hasta 22 MΩ, como la rejilla vista. E12, E24, E48, E96 y E192 no se generan aquí."],
    tables: [{ caption: "E6", columns: ["Valor"], rows: eSeries(E6) }],
  },
  rx: {
    notice: "Solo están las filas vistas. No se inventan otras reactancias.",
    tables: [
      { caption: "IEC/CEI", columns: ["mm²", "Unipolares Ω/km", "Tripolares Ω/km"], rows: [["1", "0,152", "0,107"]] },
      { caption: "NEC", columns: ["awg", "Aluminio y PVC Ω/1000 ft", "Acero Ω/1000 ft"], rows: [["14", "0,058", "0,073"]] },
    ],
  },
  rdim: {
    notice: "Solo están los dos casos vistos.",
    tables: [
      {
        caption: "Dimensiones",
        columns: ["Caso", "Conductor", "Exterior", "Peso"],
        rows: [
          ["HAR H1Z2Z2-K 1 × 1,5 mm²", "1,5 mm", "5,4 mm", "32 kg/km"],
          ["CEI FS17 1 × 1 mm²", "1,3 mm", "3 mm", "15 kg/km"],
        ],
      },
    ],
  },
  rip: {
    lines: ["IP por defecto 0 0: sin protección contra cuerpos extraños y sin protección contra el agua.", "IK 01: energía de impacto 0,14 J.", "NEMA 1: envolvente para interior. El párrafo completo no se copió."],
  },
  ratex: {
    lines: ["Selectores vistos: Grupo II, categoría 1, gas G, ia, IIA, T1 450 °C / 842 °F, EPL Ga.", "El diagrama de ejemplo no se copia como marcado certificado."],
  },
  rcls: {
    lines: ["Clase 0: solo aislamiento principal; las masas no van al conductor de protección.", "Clase III: MBTS/SELV o MBTP/PELV.", "Los párrafos de clase I y II no quedaron transcritos."],
  },
  rcctv: {
    notice: "Solo está la fila vista. La lista hasta 8K no se copió.",
    tables: [{ caption: "Resoluciones", columns: ["Nombre", "PAL", "NTSC"], rows: [["QCIF", "176x144", "176x120"]] }],
  },
  rtc: {
    notice: "Solo está el tipo visto. Los coeficientes ci siguen sin transcribir.",
    tables: [{ caption: "IEC 60584-3", columns: ["Tipo", "Materiales", "°C", "mV", "Cubierta"], rows: [["T", "Cu / Cu-Ni", "−270 / 400", "−6,258 / 20,872", "marrón"]] }],
  },
  ransi: {
    notice: "Solo están las dos filas vistas.",
    tables: [
      { caption: "Números", columns: ["Número", "Descripción"], rows: [["1", "Elemento principal"]] },
      { caption: "Sufijos", columns: ["Sufijo", "Descripción"], rows: [["_1", "Secuencia positiva"]] },
    ],
  },
  racr: {
    tables: [{ caption: "Acrónimos", columns: ["Sigla", "Inglés", "Español"], rows: [["MCB", "Miniature Circuit Breaker", "Disyuntor miniatura para proteger circuitos de baja tensión contra sobrecorriente."]] }],
  },
  rsym: {
    lines: ["IEC: el ejemplo visto es el trazo de Conductor.", "NEMA: el ejemplo visto es Earth. Los demás símbolos no se copiaron."],
  },
  rworld: {
    notice: "Solo está el país visto.",
    tables: [{ caption: "Electricidad", columns: ["País", "Monofásica", "Trifásica", "Frecuencia", "Enchufe"], rows: [["Afghanistan", "220 V", "380 V", "50 Hz", "C y F"]] }],
  },
  rsock: {
    tables: [{ caption: "Enchufes", columns: ["Tipo", "Corriente", "Tensión", "Pines", "Tierra"], rows: [["A", "15 A", "100–127 V", "2", "no"]] }],
  },
  r60320: {
    lines: ["C1/C2: hembra C1, macho C2, 0,2 A, 70 °C, sin tierra, clase II.", "C3/C4 aparece como retirado de la norma."],
  },
  r60309: {
    tables: [{ caption: "IEC 60309", columns: ["Color", "Tensión", "Frecuencia", "Polos", "Tierra"], rows: [["amarillo", "100–130 V", "50/60 Hz", "2P+E", "120° / 4h"]] }],
  },
  rnema: {
    tables: [{ caption: "NEMA", columns: ["Designación", "Tensión", "Corriente", "Polos", "Hilos", "Tierra"], rows: [["1-15R", "125 V", "15 A", "2", "2", "no"]] }],
  },
  rev: {
    lines: ["AC visto: Type 1 - J1772, Norteamérica. El clic no abrió detalle."],
  },
  rcol: {
    lines: ["IEC AC visto: L marrón, N azul, L1 marrón, L2 negro, L3 gris, PE verde-amarillo.", "Los otros bloques (NEC, CEC, China, AS/NZS) se vieron como títulos; sus colores no quedaron anotados."],
  },
  rpipe: {
    notice: "Solo está la fila vista. No se elige tubería.",
    tables: [{ caption: "Tubería", columns: ["NB inch", "DN mm", "Øe mm"], rows: [["1/8", "6", "10,29"]] }],
  },
  pin1: {
    lines: ["T568B y T568A, cable directo y cruzado. Fuente: guías públicas TIA-568. El pin 1 T568B coincide con lo visto: Transmit data +."],
    tables: [
      {
        caption: "T568B",
        columns: ["Pin", "Color", "10/100"],
        rows: [
          ["1", "blanco/naranja", "TX+"],
          ["2", "naranja", "TX−"],
          ["3", "blanco/verde", "RX+"],
          ["4", "azul", "—"],
          ["5", "blanco/azul", "—"],
          ["6", "verde", "RX−"],
          ["7", "blanco/marrón", "—"],
          ["8", "marrón", "—"],
        ],
      },
      {
        caption: "T568A",
        columns: ["Pin", "Color"],
        rows: [
          ["1", "blanco/verde"],
          ["2", "verde"],
          ["3", "blanco/naranja"],
          ["4", "azul"],
          ["5", "blanco/azul"],
          ["6", "naranja"],
          ["7", "blanco/marrón"],
          ["8", "marrón"],
        ],
      },
      {
        caption: "Cruzado T568B, extremo 2",
        columns: ["Pin extremo 1", "Cruce", "Pin extremo 2"],
        rows: [
          ["1", "1–3", "3"],
          ["2", "2–6", "6"],
          ["3", "3–1", "1"],
          ["4", "4–7", "7"],
          ["5", "5–8", "8"],
          ["6", "6–2", "2"],
          ["7", "7–4", "4"],
          ["8", "8–5", "5"],
        ],
      },
    ],
  },
  pin4: {
    lines: ["SCART hembra, vista frontal. Wikipedia, tabla EN 50049. El pin 1 coincide con lo visto: Audio output (Right)."],
    tables: [{
      caption: "SCART",
      columns: ["Pin", "Función"],
      rows: [
        ["1", "Audio output (right)"],
        ["2", "Audio input (right)"],
        ["3", "Audio output (left/mono)"],
        ["4", "Audio ground"],
        ["5", "RGB Blue ground"],
        ["6", "Audio input (left/mono)"],
        ["7", "RGB Blue"],
        ["8", "Status and aspect ratio"],
        ["9", "RGB Green ground"],
        ["10", "Clock / Data 2"],
        ["11", "RGB Green"],
        ["12", "Reserved / Data 1"],
        ["13", "RGB Red ground"],
        ["14", "Data signal ground"],
        ["15", "RGB Red"],
        ["16", "Blanking"],
        ["17", "Composite video ground"],
        ["18", "Blanking ground"],
        ["19", "Composite video output"],
        ["20", "Composite video input"],
        ["21", "Shell / chassis"],
      ],
    }],
  },
  pin5: {
    lines: ["USB 2.0 tipo A y tipo B. pinouts.org. El pin 1 coincide con lo visto: Vcc (+5 V), rojo."],
    tables: [{
      caption: "USB 2.0 A/B",
      columns: ["Pin", "Señal", "Color"],
      rows: [
        ["1", "VBUS +5 V", "rojo"],
        ["2", "D−", "blanco"],
        ["3", "D+", "verde"],
        ["4", "GND", "negro"],
      ],
    }],
  },
  pin6: {
    lines: ["HDMI tipo A. pinouts.org. El pin 1 coincide con lo visto: TMDS Data2+."],
    tables: [{
      caption: "HDMI A",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "TMDS Data2+"], ["2", "TMDS Data2 shield"], ["3", "TMDS Data2−"],
        ["4", "TMDS Data1+"], ["5", "TMDS Data1 shield"], ["6", "TMDS Data1−"],
        ["7", "TMDS Data0+"], ["8", "TMDS Data0 shield"], ["9", "TMDS Data0−"],
        ["10", "TMDS Clock+"], ["11", "TMDS Clock shield"], ["12", "TMDS Clock−"],
        ["13", "CEC"], ["14", "Utility"], ["15", "SCL"], ["16", "SDA"],
        ["17", "DDC/CEC ground"], ["18", "+5 V"], ["19", "Hot plug detect"],
      ],
    }],
  },
  pin7: {
    lines: ["VGA DE-15. pinouts.org. El pin 1 coincide con lo visto: Red video."],
    tables: [{
      caption: "VGA",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "Red"], ["2", "Green"], ["3", "Blue"], ["4", "Reserved"], ["5", "Ground"],
        ["6", "Red return"], ["7", "Green return"], ["8", "Blue return"], ["9", "+5 V"],
        ["10", "Ground"], ["11", "Reserved"], ["12", "SDA"], ["13", "HSYNC"], ["14", "VSYNC"], ["15", "SCL"],
      ],
    }],
  },
  pin8: {
    lines: ["DVI-D dual link. pinouts.org. La primera fila coincide con lo visto: TMDS data 2−. Los pines analógicos C1–C5 del DVI-I no están en esta tabla DVI-D."],
    tables: [{
      caption: "DVI-D",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "TMDS data 2−"], ["2", "TMDS data 2+"], ["3", "TMDS data 2/4 shield"],
        ["4", "TMDS data 4−"], ["5", "TMDS data 4+"], ["6", "DDC clock"], ["7", "DDC data"],
        ["8", "No connect"], ["9", "TMDS data 1−"], ["10", "TMDS data 1+"], ["11", "TMDS data 1/3 shield"],
        ["12", "TMDS data 3−"], ["13", "TMDS data 3+"], ["14", "+5 V"], ["15", "Ground"],
        ["16", "Hot plug detect"], ["17", "TMDS data 0−"], ["18", "TMDS data 0+"], ["19", "TMDS data 0/5 shield"],
        ["20", "TMDS data 5−"], ["21", "TMDS data 5+"], ["22", "TMDS clock shield"], ["23", "TMDS clock+"], ["24", "TMDS clock−"],
      ],
    }],
  },
  pin9: {
    lines: ["RS-232, lado del ordenador. pinouts.org. La primera fila del DE-9 coincide con lo visto: Data Carrier Detect."],
    tables: [
      {
        caption: "DE-9",
        columns: ["Pin", "Señal"],
        rows: [
          ["1", "DCD"], ["2", "RXD"], ["3", "TXD"], ["4", "DTR"], ["5", "GND"],
          ["6", "DSR"], ["7", "RTS"], ["8", "CTS"], ["9", "RI"],
        ],
      },
      {
        caption: "DB-25",
        columns: ["Pin", "Señal"],
        rows: [
          ["1", "Shield ground"], ["2", "TXD"], ["3", "RXD"], ["4", "RTS"], ["5", "CTS"],
          ["6", "DSR"], ["7", "System ground"], ["8", "CD"], ["9", "Reserved"], ["10", "Reserved"],
          ["11", "STF"], ["12", "Secondary CD"], ["13", "Secondary CTS"], ["14", "Secondary TXD"],
          ["15", "TX timing"], ["16", "Secondary RXD"], ["17", "RX timing"], ["18", "Local loop"],
          ["19", "Secondary RTS"], ["20", "DTR"], ["21", "Remote loop"], ["22", "RI"],
          ["23", "Data signal rate"], ["24", "TX timing"], ["25", "Test indicator"],
        ],
      },
    ],
  },
  pin10: {
    lines: ["IEEE 1394. Hardware Book. El pin 1 de 4 contactos coincide con lo visto: Twisted-pair B−."],
    tables: [
      {
        caption: "4 pines",
        columns: ["Pin", "Señal"],
        rows: [["1", "TPB−"], ["2", "TPB+"], ["3", "TPA−"], ["4", "TPA+"]],
      },
      {
        caption: "6 pines",
        columns: ["Pin", "Señal"],
        rows: [["1", "Power"], ["2", "Ground"], ["3", "TPB−"], ["4", "TPB+"], ["5", "TPA−"], ["6", "TPA+"]],
      },
    ],
  },
  pin11: {
    lines: ["Molex de 4 pines, ATX. Lifewire, especificación ATX 2.2. La primera fila coincide con lo visto: +12 V."],
    tables: [{
      caption: "Molex 4 pines",
      columns: ["Pin", "Señal", "Color"],
      rows: [["1", "+12 V", "amarillo"], ["2", "COM", "negro"], ["3", "COM", "negro"], ["4", "+5 V", "rojo"]],
    }],
  },
  pin12: {
    lines: ["SATA, segmento de datos, lado host. Wikipedia. La primera fila coincide con lo visto: Ground."],
    tables: [{
      caption: "SATA datos",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "Ground"], ["2", "A+ transmit"], ["3", "A− transmit"], ["4", "Ground"],
        ["5", "B− receive"], ["6", "B+ receive"], ["7", "Ground"],
      ],
    }],
  },
  pin13: {
    lines: ["Lightning, 8 pines. pinouts.org. La primera fila coincide con lo visto: Ground. El patillaje cambia si se gira el conector; esta tabla es la del esquema publicado."],
    tables: [{
      caption: "Lightning",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "GND"], ["2", "L0P"], ["3", "L0N"], ["4", "ID0"],
        ["5", "PWR"], ["6", "L1N"], ["7", "L1P"], ["8", "ID1"],
      ],
    }],
  },
  pin15: {
    lines: ["DisplayPort, lado fuente. pinouts.org y Wikipedia. La primera fila coincide con lo visto: Lane 0 (positive)."],
    tables: [{
      caption: "DisplayPort fuente",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "Lane 0 +"], ["2", "Ground"], ["3", "Lane 0 −"], ["4", "Lane 1 +"], ["5", "Ground"],
        ["6", "Lane 1 −"], ["7", "Lane 2 +"], ["8", "Ground"], ["9", "Lane 2 −"], ["10", "Lane 3 +"],
        ["11", "Ground"], ["12", "Lane 3 −"], ["13", "Config 1"], ["14", "Config 2"], ["15", "AUX +"],
        ["16", "Ground"], ["17", "AUX −"], ["18", "Hot plug detect"], ["19", "Return"], ["20", "DP_PWR"],
      ],
    }],
  },
  pin16: {
    lines: ["PS/2. pinouts.org. La primera fila coincide con lo visto: Data."],
    tables: [{
      caption: "PS/2",
      columns: ["Pin", "Señal"],
      rows: [["1", "Data"], ["2", "NC"], ["3", "GND"], ["4", "VCC +5 V"], ["5", "Clock"], ["6", "NC"]],
    }],
  },
  pin17: {
    lines: ["TIA-598, nota de aplicación Corning AEN029. El pin 1 coincide con lo visto: Blue."],
    tables: [{
      caption: "TIA-598",
      columns: ["Posición", "Color"],
      rows: [
        ["1", "Blue"], ["2", "Orange"], ["3", "Green"], ["4", "Brown"], ["5", "Slate"], ["6", "White"],
        ["7", "Red"], ["8", "Black"], ["9", "Yellow"], ["10", "Violet"], ["11", "Rose"], ["12", "Aqua"],
      ],
    }],
  },
  pin19: {
    lines: ["Cabecera de 40 pines. raspberry.tips. La primera fila coincide con lo visto: +3.3V."],
    tables: [{
      caption: "Raspberry Pi",
      columns: ["Pin", "Función"],
      rows: [
        ["1", "3.3 V"], ["2", "5 V"], ["3", "GPIO2 SDA"], ["4", "5 V"], ["5", "GPIO3 SCL"],
        ["6", "GND"], ["7", "GPIO4"], ["8", "GPIO14 TXD"], ["9", "GND"], ["10", "GPIO15 RXD"],
        ["11", "GPIO17"], ["12", "GPIO18"], ["13", "GPIO27"], ["14", "GND"], ["15", "GPIO22"],
        ["16", "GPIO23"], ["17", "3.3 V"], ["18", "GPIO24"], ["19", "GPIO10 MOSI"], ["20", "GND"],
        ["21", "GPIO9 MISO"], ["22", "GPIO25"], ["23", "GPIO11 SCLK"], ["24", "GPIO8 CE0"], ["25", "GND"],
        ["26", "GPIO7 CE1"], ["27", "GPIO0 ID_SD"], ["28", "GPIO1 ID_SC"], ["29", "GPIO5"], ["30", "GND"],
        ["31", "GPIO6"], ["32", "GPIO12"], ["33", "GPIO13"], ["34", "GND"], ["35", "GPIO19"],
        ["36", "GPIO16"], ["37", "GPIO26"], ["38", "GPIO20"], ["39", "GND"], ["40", "GPIO21"],
      ],
    }],
  },
  pin20: {
    lines: ["ISO 10487. PinoutGuide. El pin A1 coincide con lo visto: Speed-dependent volume control. Los colores son típicos y pueden cambiar."],
    tables: [
      {
        caption: "Bloque A",
        columns: ["Pin", "Función"],
        rows: [
          ["1", "Speed-dependent volume"], ["2", "Mute"], ["3", "Reversing light"], ["4", "Battery +12 V"],
          ["5", "Antenna"], ["6", "Illumination"], ["7", "Ignition +12 V"], ["8", "Ground"],
        ],
      },
      {
        caption: "Bloque B",
        columns: ["Pin", "Función"],
        rows: [
          ["1", "Rear right +"], ["2", "Rear right −"], ["3", "Front right +"], ["4", "Front right −"],
          ["5", "Front left +"], ["6", "Front left −"], ["7", "Rear left +"], ["8", "Rear left −"],
        ],
      },
    ],
  },
  pin21: {
    lines: ["SAE J1962, lado vehículo. DashLogic. La primera fila coincide con lo visto: Manufacturer discretion."],
    tables: [{
      caption: "OBD-II",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "Manufacturer discretionary"], ["2", "J1850 Bus +"], ["3", "Manufacturer discretionary"],
        ["4", "Chassis ground"], ["5", "Signal ground"], ["6", "CAN High"], ["7", "K line"],
        ["8", "Manufacturer discretionary"], ["9", "Manufacturer discretionary"], ["10", "J1850 Bus −"],
        ["11", "Manufacturer discretionary"], ["12", "Manufacturer discretionary"], ["13", "Manufacturer discretionary"],
        ["14", "CAN Low"], ["15", "L line"], ["16", "Battery +"],
      ],
    }],
  },
  pin22: {
    lines: ["XLR de 3 pines, audio equilibrado, EIA RS-297-A. Wikipedia. El pin 1 coincide con lo visto: masa de chasis."],
    tables: [{
      caption: "XLR 3",
      columns: ["Pin", "Función"],
      rows: [["1", "Chassis ground"], ["2", "Hot / positive"], ["3", "Cold / negative"]],
    }],
  },
  pin23: {
    lines: ["MIDI DIN de 5 pines. Especificación MIDI 1.0. La primera fila coincide con lo visto: Not connected."],
    tables: [{
      caption: "MIDI",
      columns: ["Pin", "Función"],
      rows: [["1", "Not connected"], ["2", "Shield"], ["3", "Not connected"], ["4", "Current source"], ["5", "Current sink"]],
    }],
  },
  pin27: {
    lines: ["Tarjeta SD. PinoutGuide. La primera fila coincide con lo visto: detección de tarjeta / chip select SPI."],
    tables: [{
      caption: "SD",
      columns: ["Pin", "Modo SD", "Modo SPI"],
      rows: [
        ["1", "CD/DAT3", "CS"], ["2", "CMD", "DI"], ["3", "Vss", "Vss"], ["4", "Vdd", "Vdd"],
        ["5", "CLK", "SCLK"], ["6", "Vss", "Vss"], ["7", "DAT0", "DO"], ["8", "DAT1", "reservado"], ["9", "DAT2", "reservado"],
      ],
    }],
  },
  pin28: {
    lines: ["Tarjeta SIM. Würth WR-CRD. El pin 1 coincide con lo visto: VCC."],
    tables: [{
      caption: "SIM",
      columns: ["Pin", "Señal"],
      rows: [["1", "VCC"], ["2", "RESET"], ["3", "CLOCK"], ["4", "RFU"], ["5", "GND"], ["6", "VPP"], ["7", "I/O"], ["8", "RFU"]],
    }],
  },
  pin29: {
    lines: ["LCD 16x2, HD44780. Hoja Vishay. La primera fila coincide con lo visto: GND."],
    tables: [{
      caption: "LCD 16x2",
      columns: ["Pin", "Señal"],
      rows: [
        ["1", "VSS / GND"], ["2", "VDD"], ["3", "V0 contraste"], ["4", "RS"], ["5", "R/W"], ["6", "E"],
        ["7", "D0"], ["8", "D1"], ["9", "D2"], ["10", "D3"], ["11", "D4"], ["12", "D5"], ["13", "D6"], ["14", "D7"],
        ["15", "A backlight"], ["16", "K backlight"],
      ],
    }],
  },
  pin30: {
    lines: ["IO-Link, puerto clase A. Guía de diseño IO-Link. El pin 1 M5 coincide con lo visto: L+ +24 V, marrón."],
    tables: [{
      caption: "IO-Link clase A",
      columns: ["Pin", "Señal", "Color"],
      rows: [["1", "L+ 24 V", "marrón"], ["2", "I/Q", "blanco"], ["3", "L−", "azul"], ["4", "C/Q", "negro"]],
    }],
  },
}

const SEEN_PIN: Record<string, string> = {
  pin2: "Alternativa A, pin 1: RX, DC−.",
  pin3: "RJ-9, pin 1: Microphone −. RJ-11, pin 1: R1 −.",
  pin14: "Pin 1: Ground (−).",
  pin18: "LED de dos patas, + y −, y LED RGB. Sin tabla.",
  pin24: "TS: T señal, S masa.",
  pin25: "Pin 1 masa, pin 2 señal. Audio: izquierdo blanco, derecho rojo.",
  pin26: "Primera fila: GND.",
}

export function referenceFor(id: string): { notice?: string; lines?: string[]; tables?: RefTable[] } | null {
  if (REFERENCES[id]) return REFERENCES[id]
  const seen = SEEN_PIN[id]
  if (!seen) return null
  return {
    notice: "Solo está el pin o la fila vista en pantalla. El resto del patillaje no se inventa.",
    lines: [seen],
  }
}
