# Utilidades del electricista

PWA móvil, en español de España, para cálculos de obra y cambio de unidades. Funciona en el navegador, sin cuenta y sin servidor: el cálculo se hace en el teléfono.

Es un proyecto aparte del unifilar SCADA. No usa sus pantallas ni sus datos.

La referencia funcional es **Cálculos eléctricos** / **Electrical Calculations**, de Egal Net di Ettore Gallina. El menú recoge las fichas vistas en Principal, Motor, Conversión, Recursos, Patillaje y Formulario. Las fórmulas son las transcritas de la pestaña Formulario. Una tabla normativa solo entra si hay celdas citadas; si no, la ficha avisa y no inventa amperios. No se copian tablas enteras de esa app.

## Arranque

```bash
cd electrician-tools
npm install
npm run dev
```

Abre `http://127.0.0.1:5174`. En el móvil, «Añadir a la pantalla de inicio» la instala como PWA (manifest, icono y service worker en el build).

```bash
npm test
npm run build
npm run preview
```

`npm run build` comprueba TypeScript y genera `dist/`.

## Cálculos

Cada ficha tiene campos grandes, la fórmula, el resultado con unidad y un aviso si faltan datos o no cuadran.

| En esta app | En Gallina (nombre en inglés de su web) |
| --- | --- |
| Ley de Ohm | Calculation of voltage, current and resistance |
| Potencia monofásica y trifásica (P, Q, S, U, I) | Active, reactive and apparent power; voltage; current |
| Impedancia | Impedance; impedance from resistance and reactance |
| Caída de tensión | Calculation of voltage drop |
| Sección de cable | Conductor sizing |
| Longitud máxima | Maximum wire length (ΔV) |
| Resistencia del conductor | Cable resistance; calculation of resistance |
| Pérdidas en el cable | Power losses in cables; Joule effect |
| Cortocircuito (Z, transformador, final de línea) | Short-circuit current at a point; short-circuit current with transformer substation |
| Energía específica K²S² | Admissible specific energy of the cable (K²S²) |
| Tierra y diferencial | Earthing system and coordination with residual current device |
| Corriente de neutro | Neutral current |
| Factor de potencia | Calculation of power factor |
| Corrección del factor de potencia | Power factor correction |
| Condensador a otra tensión | Capacitor power at a different voltage |
| Resistencias serie y paralelo | Sum of resistors |
| Condensadores serie y paralelo | Sum of capacitors |
| Reactancia | Reactance |
| Frecuencia de resonancia | Resonant frequency |
| Estrella–triángulo | Delta-star conversion |
| Divisores de tensión y de corriente | Voltage divider; current divider |
| Transformador | Primary/Secondary winding of transformer |
| Motor: intensidad, potencia, tensión, η, cos φ | Motor current, power, voltage, efficiency, power factor |
| Motor: velocidad, deslizamiento y par P/ω | Motor speed; motor slip; power / torque |
| Energía (kWh y J) | Energy conversion |
| Duración de batería | Battery life |
| Conversión de unidades | Ver la tabla siguiente |

### Unidades

Tensión (mV, V, kV y eficaz/pico/pico a pico), corriente, potencia (W, kW, MW, CV, HP), energía (J, Wh, kWh, kcal), resistencia, sección (mm², kcmil y AWG), longitud, temperatura, frecuencia (Hz y rad/s), Ah↔kWh, var↔µF y sen/cos/tg/φ.

Esas conversiones están en la web de Gallina: voltage RMS and peak, power, energy, wire size, AWG, length, temperature, frequency / angular speed, Ah–kWh, var/µF y sin/cos/tan/φ.

## Criterio de las fórmulas

- Caída y sección: `ΔU = k · L · I · cos φ / (γ · S)`, con `k = 2` en monofásico y `k = √3` en trifásico. La reactancia es opcional.
- Conductividad a 20 °C: cobre 56 y aluminio 35 m/(Ω·mm²), corregida con `α` (0,00393 y 0,00403 /°C).
- La intensidad admisible de la sección es una tabla reducida de IEC 60364-5-52 (PVC/XLPE, métodos B1 y C, 30 °C, un circuito), reproducida en documentación de fabricante. No lleva factores de corrección.
- `k` del K²S²: Cu PVC 115, Cu XLPE 143, Al PVC 76, Al XLPE 94 (IEC 60364-4-43).
- El cortocircuito en bornes del transformador supone red infinita: `Icc = In · 100 / uk`. Al final de la línea la fuente se toma como reactancia pura. No es un cálculo IEC 60909.
- El coste en €/kWh es una ayuda de obra. Gallina documenta la conversión de energía; el precio de la tarifa no está en el listado de Cálculos eléctricos. El mismo autor tiene otra app, Consumo eléctrico.

## Lista Principal

La pantalla de inicio sigue el menú Principal de Cálculos eléctricos, en dos columnas. IEC (UNE-HD 60364-5-52) calcula con las tablas B.52.2 a B.52.13 y, en aislamiento mineral, B.52.6 a B.52.9: solo celdas publicadas. NEC, CEC y CEI calculan con las celdas citadas abajo. Si la sección, la temperatura o el método no está en esa fuente, la ficha avisa y no inventa amperios.

Calculan, con la fórmula transcrita y datos que escribe quien usa la ficha: barras, dispositivos (In e Iz de entrada), protección al cortocircuito, K²S² (K de IEC 60364-4-43 ya citado, o K escrito; CEI pide K), corriente de empleo, reactancia, impedancia desde R y X, corrección del factor de potencia, transformador MT/BT, condensador a otra tensión, tierra, cortocircuitos, R/X/Z, temperatura del cable, pérdidas, neutro, cargas distribuidas, sumas, resonancia, divisores, Zener, resistencia de caída y de LED, batería, transformador, antena, sensores PT/NI/CU/NTC, Joule, riesgo SPD, y las fichas de Motor salvo la corriente NEC y los esquemas. Formulario muestra las 67 entradas transcritas.

Quedan en aviso o referencia, sin tabla inventada: conductos y bandejas, códigos de color y SMD, fusibles, CCTV, señales analógicas, alumbrado de emergencia, corriente a plena carga NEC, esquemas y clases del motor, SWG, y los recursos y patillajes sin fuente citada. La tabla AWG es la que ya estaba en esta app.

## Fuentes de NEC, CEC y CEI

Solo se usan celdas leídas en estas reproducciones. No se copian amperios de una norma a otra.

### NEC

- Ampacidad de cobre a 60 °C, TW y UF, no más de tres conductores, 30 °C: NFPA 70, Table 310.16. Reproducción completa de la columna: [wireampacitychart.com](https://wireampacitychart.com/), NEC 2023. 14 AWG = 15 A … 2000 kcmil = 555 A.
- Corrección por ambiente, columna 60 °C: Table 310.15(B)(1). La misma página. 26–30 °C = 1,00; 36–40 °C = 0,82.
- Agrupamiento: Table 310.15(C)(1). Menos de 4 conductores = 100 %; 4–6 = 80 %.
- Carga continua: 210.19(A)(1) y 210.20(A). Ampacidad y dispositivo ≥ carga no continua + 125 % de la continua. Con el selector «Al 100 %», la continua cuenta al 100 %. El dimensionado no trae selector y aplica el 125 %.
- Tope de 14, 12 y 10 AWG de cobre: 240.4(D), 15, 20 y 30 A. Calibres normalizados: 240.6(A), lista reproducida en [learn-the-nec.com](https://learn-the-nec.com/guides/nec-240-6-standard-breaker-sizes). No se usa el salto de 240.4(B) al calibre siguiente: In no supera la ampacidad corregida.
- Paralelos desde 1/0 AWG: 310.10(G), resumen de EC&M.
- Cobre desnudo al aire: Table 310.21, ahora 310.15(B)(21), 40 °C, conductor a 80 °C. Reproducción en [OmniCable](https://www.omnicable.com/ca/resources/technical-resources/nec-ampacity-data) y en el PDF de InspectApedia del artículo 310. 8 AWG = 98 A. La tabla no trae 14, 12, 10, 3, 1, 350, 400, 600, 700, 800 ni 900: esas tallas avisan. La banda 26–30 °C también avisa, porque no quedó citada la columna de corrección del conductor desnudo.

### CEC

- Ampacidad de cobre en canalización, 60 °C: CSA C22.1:24, Table 2. Reproducción: [hongbinli.ca](https://hongbinli.ca/tools/conductor-ampacity/). 14 AWG = 15 A … 2000 kcmil = 555 A. Es la tabla CEC, contrastada en esa página, no una copia de la tabla NEC.
- Temperatura: Table 5A, en la misma página. A 30 °C o menos no hay corrección. El formulario de canalización solo ofrece 26–30 °C.
- Agrupamiento: Table 5C. 1–3 conductores = 1,00; 4–6 = 0,80. La tabla 5C de la edición de 1998, con esas dos filas, está en el manual reproducido en rennlist.
- Carga continua: Rule 8-104. Con equipo al 80 %, la continua no pasa del 80 % de la ampacidad en canalización. Con equipo al 100 %, no pasa del 100 %. Resumen: [ETEM Engineering](https://etemengineering.ca/articles/wire-size-ampacity-cec) e IAEI. El dimensionado no trae selector y asume el 80 %.
- Tope de 14, 12 y 10 AWG de cobre: Rule 14-104 2), 15, 20 y 30 A, citado por IAEI. Serie de dispositivos: Table 13, lista pública hasta 400 A en [AskHVAC](https://askhvac.ca/electrical/breaker-size-calculator). Por encima de 400 A la coordinación avisa. No se usa el salto de 14-104 1) a).
- Paralelos desde 1/0 AWG: Rule 12-108.
- Cobre desnudo: Rule 4-004 remite a Table 66. No apareció una reproducción pública con los amperios de cada calibre. La ficha CEC de desnudos avisa y no toma los 98 A de la tabla NEC ni la columna de hilo desnudo de una Table 1 antigua.

### CEI

- Pose 1 unipolar = método 1U: extracto ministerial [va.mite.gov.it, documento 87187](https://va.mite.gov.it/File/Documento/87187), tablas de CEI-UNEL 35024/1. Cobre PVC, 2 conductores: 1,5 mm² = 14,5 A … 240 mm² = 320 A. Con 3 conductores: 13,5 A … 286 A. Las secciones 1, 300, 400, 500 y 630 mm² llevan guion y avisan.
- k1 en aire, PVC: tabla 6 del mismo extracto. Solo los saltos de 5 °C publicados, de 10 a 60 °C. 30 °C = 1. Otra temperatura avisa.
- k2 en fascio: CEI-UNEL 35024/1, tabla de raggruppamento, reproducida en el manual KME de cable mineral y en fichas de fabricante. 1 circuito = 1; 2 = 0,80; …; 9 = 0,50; 12 = 0,45; 16 = 0,41; 20 = 0,38. Un recuento que no está en la tabla avisa.
- La tabla cargada es de cobre. El aluminio avisa. El formulario ofrece XLPE y la tabla distingue EPR: XLPE avisa y no se trata como EPR.
- Mineral: CEI-UNEL 35024/2, Tabla I/1, unipolar H 750 V revestido, pose 11, 2 cables en plano fijados a pared o techo. Manual KME, edición inglesa. 1,5 mm² = 25 A … 240 mm² = 514 A.
- k1 mineral: Tabla III del mismo manual, cable revestido expuesto al tacto, vaina 70 °C. 30 °C = 1. Saltos publicados de 10 a 60 °C.
- k2 mineral, pose 11: Tabla IV, un estrato en pared, de 1 a 9 circuitos. Por encima de 9 avisa.
- Coordinación: CEI 64-8, Ib ≤ In ≤ Iz. In usa la serie comercial ya cargada en la ficha IEC; no es una tabla de calibres CEI. No se comprueba I2 ≤ 1,45 Iz porque el formulario no pide la curva.

### Caída

La caída de NEC, CEC y CEI usa `ΔU = k · L · I · cos φ / (γ · n · S)` y la conductividad de esta app (cobre 56 a 20 °C). NEC y CEC toman γ a 60 °C; CEI, a 70 °C. La sección AWG es la geométrica, mm² = kcmil × 0,5067. No es una tabla de resistencia del Chapter 9 ni de UNEL 35023. La coordinación NEC y CEC no pide longitud: no comprueba la caída.

## Avisos que siguen abiertos

- Conductos y bandejas: no hay fórmula transcrita ni tabla de llenado citada.
- K de CEI, corriente a plena carga NEC, SWG, códigos de color, caída unitaria, dimensiones de cable, IP/IK, ATEX y patillajes: la ficha está y avisa. No se inventan amperios ni pines.
- Termopares: la fórmula nombra ci, pero los coeficientes no están transcritos.
- El cortocircuito mínimo y la longitud por Isc no aplican la tabla de reducción por reactancia, que no se copió.
- No hay GPS, fotovoltaica, selección de tubería ni luminosidad. Diámetros de tubería queda como aviso, sin tabla.

Los coeficientes internos de la app de Gallina no son públicos. Los números de esta PWA siguen las fórmulas citadas arriba; no son una copia certificada de su motor ni sustituyen al REBT, a la IEC o al proyecto.
