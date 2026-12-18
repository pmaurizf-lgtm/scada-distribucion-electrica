# Utilidades del electricista

PWA móvil, en español de España, para cálculos de obra y cambio de unidades. Funciona en el navegador, sin cuenta y sin servidor: el cálculo se hace en el teléfono.

Es un proyecto aparte del unifilar SCADA. No usa sus pantallas ni sus datos.

La referencia funcional es **Cálculos eléctricos** / **Electrical Calculations**, de Egal Net di Ettore Gallina (iOS, Mac y Android). El listado se contrastó con la [web del autor](https://www.egalnetsoftwares.com/apps/electrical_calculations/) (versión de escritorio 11.2.2) y con la ficha de la [App Store en España](https://apps.apple.com/es/app/c%C3%A1lculos-el%C3%A9ctricos/id993232048). Aquí hay una selección práctica con fórmulas de taller, no las más de 200 fichas, tablas normativas completas ni patillajes de esa app.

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

La pantalla de inicio sigue el menú Principal de Cálculos eléctricos. IEC (UNE-HD 60364-5-52) calcula con las tablas B.52.2 a B.52.13 y, en aislamiento mineral, B.52.6 a B.52.9: solo celdas publicadas. NEC, CEC y CEI muestran el formulario y el aviso «Tabla pendiente»; no se inventan amperios. Barras, bandejas, dispositivos, protección al cortocircuito, K²S², corriente de empleo, reactancia, impedancia desde R y X y corrección del factor de potencia están visibles como «Próximamente».

## Documentado en Gallina y no incluido

La función existe en su catálogo, pero aquí no está porque hace falta su base de tablas o la fórmula no está publicada:

- Tubos, bandejas, embarrados y las fichas marcadas como próximamente en el menú.
- Caída y sección con cargas repartidas, corriente mínima de cortocircuito según IEC 60909 y el modelo de temperatura del cable. La longitud por disparo magnético de esta PWA es una hipótesis de bucle resistivo, no un cálculo IEC 60909.
- Corrección del factor de potencia específica de transformadores MT/BT.
- Corriente de plena carga NEC, paso de motor trifásico a monofásico y condensador de motor monofásico (constan el nombre, no la fórmula).
- Esquemas de bornes, marcado de terminales y clases de aislamiento del motor.
- Códigos de color, SMD, fusibles, LED, Zener, antena, CCTV, termopares y señales analógicas.
- Tablas y patillajes: curvas, IP/IK, ATEX, símbolos, clavijas, conectores y pines (RJ-45, USB, HDMI, etc.).
- Conversiones que no son del día a día en esta selección: SWG, presión, Gauss/Tesla, par en otras unidades, bytes, ángulos geométricos y m/s a partir de rpm (haría falta el radio).
- Informes PDF.

Los coeficientes internos de la app de Gallina no son públicos. Los números de esta PWA siguen las fórmulas citadas arriba; no son una copia certificada de su motor ni sustituyen al REBT, a la IEC o al proyecto.
