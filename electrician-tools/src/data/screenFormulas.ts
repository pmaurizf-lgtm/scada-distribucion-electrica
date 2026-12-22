/** Fórmulas que cada ficha de Principal aplica de verdad. */

export const SIZING_FX: Record<"iec" | "nec" | "cec", string[]> = {
  iec: [
    "Ib ≤ Iz",
    "ΔU ≤ ΔUmax",
    "Ib corriente de empleo (A). Iz ampacidad (A). ΔU caída de tensión (V). ΔUmax máxima caída de tensión (V).",
    "Se empieza en 1,5 mm² y se sube de sección si Ib > Iz o si la caída supera el máximo.",
    "Continua: Ib = P / U. Monofásica y bifásica: Ib = P / (U × cos φ). Trifásica: Ib = P / (√3 × U × cos φ).",
    "Bifásica no usa √3. Su Iz sale de la columna citada de 2 conductores cargados.",
  ],
  nec: [
    "Inon-cont + 1,25 Icont ≤ Iz",
    "ΔU ≤ ΔUmax",
    "Inon-cont carga no continua (A). Icont carga continua (A). Iz ampacidad (A). ΔU caída de tensión (V). ΔUmax máxima caída de tensión (V).",
    "Se empieza en 14 AWG.",
    "Continua: I = P / U. Monofásica y bifásica: I = P / (U × cos φ). Trifásica: I = P / (√3 × U × cos φ).",
    "Bifásica no usa √3. La tabla citada admite hasta 3 conductores cargados.",
  ],
  cec: [
    "En canaleta o conducto: Inon-cont + (100/80) Icont ≤ Iz",
    "Único al aire libre: Inon-cont + (100/70) Icont ≤ Iz",
    "ΔU ≤ ΔUmax",
    "Inon-cont carga no continua (A). Icont carga continua (A). Iz ampacidad (A). ΔU caída de tensión (V). ΔUmax máxima caída de tensión (V).",
    "Se empieza en 14 AWG.",
    "Esta pestaña calcula en canaleta o conducto. No hay tabla citada de conductor único al aire libre, así que esa desigualdad no se aplica.",
    "Continua: I = P / U. Monofásica y bifásica: I = P / (U × cos φ). Trifásica: I = P / (√3 × U × cos φ).",
  ],
}

export const COORD_FX: Record<"iec" | "cei" | "nec" | "cec", string[]> = {
  iec: [
    "Interruptor: Ib ≤ In ≤ Iz",
    "Fusible: Ib ≤ In ≤ Iz, con If = 1,6 In y If ≤ 1,45 Iz",
    "ΔU ≤ ΔUmax",
    "Ib = P / (U × cos φ) en monofásica y bifásica. En trifásica, Ib = P / (√3 × U × cos φ).",
  ],
  cei: [
    "Ib ≤ In ≤ Iz",
    "Iz = I0 × k1 × k2 × n",
    "ΔU ≤ ΔUmax",
    "Solo pose 1, cobre y PVC. Bifásica usa la columna citada de 2 conductores. Ib = P / (U × cos φ).",
  ],
  nec: [
    "Al 80 %: Inon-cont + 1,25 Icont ≤ In ≤ Iz",
    "Al 100 %: Inon-cont + Icont ≤ In ≤ Iz",
    "ΔU ≤ ΔUmax",
    "Bifásica: I = P / (U × cos φ). No se usa √3.",
  ],
  cec: [
    "Al 80 %, en canaleta o conducto: Inon-cont + (100/80) Icont ≤ In ≤ Iz",
    "Al 100 %, en canaleta o conducto: Inon-cont + Icont ≤ In ≤ Iz",
    "ΔU ≤ ΔUmax",
    "Esta pestaña no calcula el conductor único al aire libre.",
    "Bifásica: I = P / (U × cos φ). No se usa √3.",
  ],
}

export const INSULATED_FX: Record<"iec" | "cei" | "nec" | "cec", string[]> = {
  iec: ["Iz = Iz_tabla × kt × kg × n", "kt de B.52.14 y kg de B.52.17. Sin celda citada no hay amperios."],
  cei: ["Iz = I0 × k1 × k2 × n", "Solo método 1, cobre y PVC. Una sección que la tabla no publica no se calcula."],
  nec: ["Iz = I_tabla × kt × kg × n", "NEC Table 310.16, cobre, 60 °C. Un calibre fuera de la tabla no se rellena."],
  cec: ["Iz = I_tabla × kt × kg × n", "CEC Table 2, cobre, 60 °C. Un calibre fuera de la tabla no se rellena."],
}

export const MINERAL_FX: Record<"iec" | "cei" | "nec" | "cec", string[]> = {
  iec: ["Iz = Iz_tabla × kt × kg × n", "Aislamiento mineral, columnas citadas. Sin celda no hay amperios."],
  cei: ["Iz = I0 × k1 × n", "Solo pose 11 revestida de PVC. Sin celda no hay amperios."],
  nec: ["Iz = I_tabla × n", "NEC Table 310.21, cobre desnudo. Un calibre que la tabla no trae no se calcula."],
  cec: ["No hay reproducción citada de la tabla de desnudos CEC. Esta pestaña avisa y no da amperios."],
}

const FIXED: Record<string, string[]> = {
  drop: [
    "ΔU = k × L × I × cos φ / (γ × n × S)",
    "I = P / (U × cos φ) en monofásica y bifásica. En trifásica, I = P / (√3 × U × cos φ). En continua, I = P / U.",
    "k = 2 en continua, monofásica y bifásica. k = √3 en trifásica.",
  ],
  current: [
    "Tensión / Potencia. Continua: I = P / U. Monofásica y bifásica: I = P / (U × cos φ). Trifásica: I = P / (√3 × U × cos φ).",
    "Tensión / Impedancia. Continua, monofásica y bifásica: I = U / Z. Trifásica: I = U / (√3 × Z).",
    "Tensión / Resistencia. Continua: I = U / R. Monofásica y bifásica: I = (U × cos φ) / R. Trifásica: I = (U × cos φ) / (√3 × R).",
    "Potencia / Impedancia. Monofásica y bifásica: I = √(P / (Z × cos φ)). Trifásica: I = √(P / (√3 × Z × cos φ)).",
    "Potencia / Resistencia: I = √(P / R).",
  ],
  voltage: [
    "Corriente / Potencia. Continua: U = P / I. Monofásica y bifásica: U = P / (I × cos φ). Trifásica: U = P / (√3 × I × cos φ).",
    "Corriente / Resistencia: U = I × R.",
  ],
  active: [
    "Continua: P = U × I.",
    "Monofásica y bifásica: P = U × I × cos φ.",
    "Trifásica: P = √3 × U × I × cos φ.",
  ],
  apparent: ["Monofásica y bifásica: S = U × I.", "Trifásica: S = √3 × U × I.", "Continua: S = U × I."],
  reactive: ["Monofásica y bifásica: Q = U × I × sen φ.", "Trifásica: Q = √3 × U × I × sen φ.", "Continua: Q = 0."],
  pf: ["Monofásica y bifásica: cos φ = P / (U × I).", "Trifásica: cos φ = P / (√3 × U × I)."],
  resistance: [
    "Continua: R = U / I.",
    "Monofásica y bifásica: R = (U / I) × cos φ.",
    "Trifásica: R = (U / (√3 × I)) × cos φ.",
  ],
  impedance: ["Monofásica y bifásica: Z = U / I.", "Trifásica: Z = U / (√3 × I)."],
  lmax: [
    "L = ΔU × γ × n × S / (k × I × cos φ)",
    "k = 2 en continua, monofásica y bifásica. k = √3 en trifásica.",
    "I = P / (U × cos φ) en monofásica y bifásica. En trifásica, I = P / (√3 × U × cos φ).",
  ],
  lisc: [
    "L = U_bucle / (Ia × ρ × (1/(n_f × S_f) + 1/(n_n × S_n)))",
    "Trifásico + neutro: U_bucle = U / √3. Fase-fase y monofásico: U_bucle = U.",
    "Ia vacía: curva B × 5, C × 10 o D × 20 sobre In.",
  ],
  bus: ["I = 24,9 × S^0,5 × p^0,39 × θ^0,61 / √[1 + α (θ + 25) ρ] × 1 / √(Rac/Rdc) × 1 / √[1 − 0,015 (θ + 25) / 10]"],
  tray: ["Área de cables ≤ área del tubo × porcentaje de llenado (NEC Chapter 9, tablas 1, 4 y 5).", "IEC, CEI y CEC no calculan: no hay tabla citada."],
  devices: [
    "IEC, interruptor: Ib ≤ In ≤ Iz.",
    "IEC, fusible: Ib ≤ I2 ≤ 0,906 Iz ; If = 1,6 In ; If ≤ 1,45 Iz.",
    "NEC al 80 %: Inon-cont + 1,25 Icont ≤ In ≤ Iz. Al 100 %: Inon-cont + Icont ≤ In ≤ Iz.",
    "CEC en canaleta, al 80 %: Inon-cont + (100/80) Icont ≤ In ≤ Iz. Al aire, al 80 %: Inon-cont + (100/70) Icont ≤ Iz.",
  ],
  scable: ["(I²t) ≤ K²S²", "Smin = (I × √t) / K"],
  k2s2: ["E = K² × S²"],
  ib: [
    "Monofásica y bifásica: I = P / (U × cos φ × η). Trifásica: I = P / (√3 × U × cos φ × η).",
    "Desde S: I = S / (k × U), con k = 1 en monofásica y bifásica y k = √3 en trifásica.",
    "Ib = Fc × Ku × n × I.",
  ],
  reactance: ["XL = ω × L", "XC = 1 / (ω × C)", "ω = 2 × π × f"],
  zrx: ["Serie: Z = √(R² + X²)", "Paralelo: Z = (R × X) / √(R² + X²)"],
  pfc: ["Qc = P (tan φ − tan φdes)", "C = Qr / (2 × π × f × U²)", "En triángulo: C = Qr / (2 × π × f × U² × 3)"],
  trqc: ["Q = (S × I0) / 100"],
  capu: ["Qf = Qc × (Uin / Uc)² × fin / fc"],
  earth: ["Re según el electrodo", "Re ≤ UL / Idn"],
  scp: ["Isc = (c × U) / (k × √[(RQ + RL)² + (XQ + XL)²])", "c = 1,1"],
  sct: ["Ik3F = (1,1 × U2n) / (√3 × ZTk)"],
  scmin: [
    "L–L: Isc = (0,8 × U × SL) / (1,5 × ρ × 2 × L)",
    "L–N: Isc = (0,8 × U0 × SL) / (1,5 × ρ × (SL/SN + 1) × L)",
  ],
  rxz: ["R = ρ × L / S", "Rt = R20 × [1 + α (t − 20)]", "X = 2 × π × f × L", "Z = √(R² + X²)"],
  cabletemp: ["Δθc = Δθz × (Ic / Iz)²", "θc = θamb + Δθc"],
  loss: ["P = I² × R × n", "n = 2 en continua, monofásica y bifásica. n = 3 en trifásica."],
  neut: ["IN = √(IA² + IB² + IC² − IA×IB − IB×IC − IA×IC)"],
  dist: [
    "ΔU = k × I × (R × cos φ + X × sen φ) × L × (n + 1) / 2",
    "k = 2 en continua, monofásica y bifásica. k = √3 en trifásica.",
  ],
  rcode: ["IEC 60062: dígitos × multiplicador. La última banda es la tolerancia."],
  rvalue: ["El valor se escribe con las bandas IEC 60062 de la tolerancia elegida."],
  smd: ["Tres cifras: las dos primeras × 10^tercera. Con BS 1852, la letra marca el decimal."],
  ccode: ["Tres cifras: las dos primeras × 10^tercera, en pF."],
  lcode: ["IEC 60062: L(µH) = (10 × d1 + d2) × multiplicador."],
  fuses: ["Diazed: el color del indicador da la corriente nominal citada.", "Cuchilla: el color da la corriente nominal citada.", "Cuatro bandas: el caso visto no da una regla para otras bandas."],
  sumr: ["Serie: R = Σ Ri", "Paralelo: R = 1 / Σ (1/Ri)"],
  sumc: ["Serie: C = 1 / Σ (1/Ci)", "Paralelo: C = Σ Ci"],
  reson: ["f = 1 / (2 × π × √(L × C))"],
  vdiv: ["Vout = (Vin × R2) / (R1 + R2)"],
  idiv: ["I1 = (R2 × I) / (R1 + R2)", "I2 = (R1 × I) / (R1 + R2)"],
  zener: ["R = (Uin − Uz) / A"],
  rdrop: ["R = (Uin − Uout) / A"],
  led: ["R = (Uin − Uled) / A"],
  batt: ["t = 20 × (C / (I × 20))^k"],
  xfmr: ["Up / Us = Np / Ns"],
  ant: ["λ = (k × c) / f", "c = 299792,458 km/s. f en kHz."],
  sensor: ["R = R0 × e^(β (1/T − 1/Tref)) en NTC. PT, NI, CU y termopar usan su pendiente citada."],
  analog: ["Salida = Smin + (Valor − Emin) × (Smax − Smin) / (Emax − Emin)"],
  joule: ["P = R × I²", "E = R × I² × t"],
  spd: ["CRL = fenv / (Lp × Ng)", "Lp = 2 LPAL + LPCL + 0,4 LPAH + 0,2 LPCH"],
  emerg: ["Ib = n × P / (U × cos φ)", "Ib ≤ 0,6 In"],
}

export function formulasFor(id: string): string[] | null {
  return FIXED[id] ?? null
}
