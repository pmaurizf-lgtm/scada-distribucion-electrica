import type { ReactNode } from "react"

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
}

function cable() {
  return (
    <>
      <circle cx="12" cy="12" r="7.2" />
      <circle cx="12" cy="12" r="4.4" />
      <circle cx="12" cy="9.6" r="1.15" />
      <circle cx="9.8" cy="13.4" r="1.15" />
      <circle cx="14.2" cy="13.4" r="1.15" />
    </>
  )
}

function motor() {
  return (
    <>
      <rect x="5.2" y="7.2" width="11.2" height="9.6" rx="2" />
      <path d="M16.4 10.2h2.4v3.6h-2.4" />
      <path d="M8 12h5.4" />
      <path d="M7.2 16.8v1.6M14.4 16.8v1.6" />
    </>
  )
}

function meter() {
  return (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 12 15.4 8.6" />
      <path d="M8.2 15.6h7.6" />
    </>
  )
}

function resistor() {
  return <path d="M3.5 12h3l1.4-3.2 2.8 6.4 2.8-6.4 1.4 3.2H20.5" />
}

function capacitor() {
  return (
    <>
      <path d="M4 12h6M14 12h6" />
      <path d="M10 6.5v11M14 6.5v11" />
    </>
  )
}

function coil() {
  return <path d="M3.5 12h2.2c.6-3 1.4-3 2 0s1.4 3 2 0 1.4-3 2 0 1.4 3 2 0 1.4-3 2 0H20.5" />
}

function transformer() {
  return (
    <>
      <path d="M4 7.5c1.4 0 1.4 2.2 0 2.2s-1.4 2.2 0 2.2 1.4 2.2 0 2.2 1.4 2.2 0 2.2" />
      <path d="M20 7.5c-1.4 0-1.4 2.2 0 2.2s1.4 2.2 0 2.2-1.4 2.2 0 2.2 1.4 2.2 0 2.2-1.4 2.2 0 2.2" />
      <path d="M10.2 5.5v13M13.8 5.5v13" />
    </>
  )
}

function breaker() {
  return (
    <>
      <rect x="7" y="4" width="10" height="16" rx="1.5" />
      <path d="M12 7.2v4.2l2.4 2.2" />
      <path d="M10 16.6h4" />
    </>
  )
}

function fuse() {
  return (
    <>
      <rect x="5" y="9" width="14" height="6" rx="1.2" />
      <path d="M3 12h2M19 12h2M8.2 12h7.6" />
    </>
  )
}

function ground() {
  return (
    <>
      <path d="M12 4v8" />
      <path d="M6.5 12h11M8.2 15.2h7.6M10 18.4h4" />
    </>
  )
}

function plug() {
  return (
    <>
      <path d="M9 4.5v4M15 4.5v4" />
      <rect x="7" y="8.5" width="10" height="7" rx="1.4" />
      <path d="M12 15.5v4" />
    </>
  )
}

function table() {
  return (
    <>
      <rect x="4.5" y="5" width="15" height="14" rx="1.4" />
      <path d="M4.5 9.2h15M4.5 13.4h15M10 5v14" />
    </>
  )
}

function formula() {
  return (
    <>
      <path d="M6 6.5h12M6 12h8M6 17.5h10" />
      <path d="M16.5 10.2 19 12l-2.5 1.8" />
    </>
  )
}

const ICONS: Record<string, ReactNode> = {
  "principal:sizing": cable(),
  "principal:coord": (
    <>
      <circle cx="9" cy="12" r="5.2" />
      <circle cx="9" cy="12" r="2.6" />
      <rect x="14.2" y="7.2" width="5.4" height="9.6" rx="1" />
      <path d="M16.9 9.4v2.4" />
    </>
  ),
  "principal:drop": (
    <>
      <path d="M4 8h16" />
      <path d="M12 8v9m0 0-3-3m3 3 3-3" />
    </>
  ),
  "principal:current": <path d="M3.5 12h3.2l1.8-5 3.4 10 1.8-5H20.5" />,
  "principal:voltage": meter(),
  "principal:active": (
    <>
      <path d="M4 16.5h16" />
      <path d="M5 16.5c1.6-7 3.2-7 4.8 0s3.2 7 4.8 0 3.2-7 4.4 0" />
    </>
  ),
  "principal:apparent": (
    <>
      <path d="M5 17V9h3.4v8H5zm5.3 0V6h3.4v11h-3.4zm5.3 0v-5H19v5h-3.4z" />
    </>
  ),
  "principal:reactive": <path d="M4 12c2.2-6 4.2-6 6.2 0s4 6 6.2 0 3.2-4 3.6-2" />,
  "principal:pf": (
    <>
      <path d="M5 18.5 18.5 6" />
      <path d="M5 18.5h8" />
      <path d="M8.2 18.5a4 4 0 0 1 2.2-3.4" />
    </>
  ),
  "principal:resistance": resistor(),
  "principal:impedance": (
    <>
      <path d="M5 18.5 12 5.5l7 13H5z" />
      <path d="M8.2 14.5h7.6" />
    </>
  ),
  "principal:lmax": (
    <>
      <path d="M4 12h16" />
      <path d="M6.5 9v6M17.5 9v6" />
      <path d="M9 7.5h6" />
    </>
  ),
  "principal:lisc": <path d="M13 3.8 7 13.2h4.4L10 20.2l7.2-10.2H13l0-6.2z" />,
  "principal:insulated": (
    <>
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M10.2 8h3.6M10.2 12h3.6M10.2 16h3.6" />
    </>
  ),
  "principal:mineral": (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="1.2" />
      <rect x="9" y="9" width="6" height="6" />
    </>
  ),
  "principal:bus": (
    <>
      <path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h15" />
      <path d="M7 7.5v9" />
    </>
  ),
  "principal:tray": (
    <>
      <path d="M3.5 8h17v3.2H3.5z" />
      <path d="M6 11.2v5.4M18 11.2v5.4M6 16.6h12" />
    </>
  ),
  "principal:devices": breaker(),
  "principal:scable": (
    <>
      {cable()}
      <path d="M17.5 4.5 15 8h2.2L16 11" />
    </>
  ),
  "principal:k2s2": (
    <>
      <rect x="5" y="6" width="14" height="12" rx="1.4" />
      <path d="M8 10h8M8 14h5" />
    </>
  ),
  "principal:ib": (
    <>
      <path d="M5 17.5 12 5.5l7 12" />
      <path d="M8.5 17.5h7" />
    </>
  ),
  "principal:reactance": coil(),
  "principal:zrx": (
    <>
      {resistor()}
      <path d="M7 18.5h10" />
    </>
  ),
  "principal:pfc": (
    <>
      {capacitor()}
      <path d="M12 4.2v2.2" />
    </>
  ),
  "principal:trqc": transformer(),
  "principal:capu": capacitor(),
  "principal:earth": ground(),
  "principal:scp": (
    <>
      <path d="M4 12h5" />
      <path d="M15 12h5" />
      <path d="M10 8.5 13.5 12 10 15.5" />
    </>
  ),
  "principal:sct": (
    <>
      {transformer()}
      <path d="M12 3.6v1.6" />
    </>
  ),
  "principal:scmin": (
    <>
      <path d="M4 16.5h16" />
      <path d="M7 16.5 12 7l5 9.5" />
    </>
  ),
  "principal:rxz": (
    <>
      {cable()}
      <path d="M4 20h16" />
    </>
  ),
  "principal:ctemp": (
    <>
      <path d="M10 4.5h4v9.2a3.2 3.2 0 1 1-4 0z" />
      <path d="M12 8v6" />
    </>
  ),
  "principal:loss": (
    <>
      {cable()}
      <path d="M4.5 7.5c1-.8 1-.8 2 0M17.5 16.5c1-.8 1-.8 2 0" />
    </>
  ),
  "principal:neut": (
    <>
      <path d="M5 7h14M5 12h14M5 17h8" />
      <path d="M16 17h3" />
    </>
  ),
  "principal:dist": (
    <>
      <path d="M4 8h16" />
      <path d="M7 8v4M12 8v6M17 8v4" />
      <path d="M5.5 14h3M10.5 16h3M15.5 14h3" />
    </>
  ),
  "principal:rcode": (
    <>
      {resistor()}
      <path d="M8 8.2v2M12 8.2v2M16 8.2v2" />
    </>
  ),
  "principal:rvalue": (
    <>
      {resistor()}
      <path d="M8 17.5h8" />
    </>
  ),
  "principal:smd": (
    <>
      <rect x="6" y="8" width="12" height="8" rx="1" />
      <path d="M4 10.2h2M4 13.8h2M18 10.2h2M18 13.8h2" />
    </>
  ),
  "principal:ccode": capacitor(),
  "principal:ctable": (
    <>
      {table()}
      <path d="M12.5 11v4" />
    </>
  ),
  "principal:lcode": (
    <>
      {coil()}
      <path d="M8 8v2M12 8v2M16 8v2" />
    </>
  ),
  "principal:lalpha": (
    <>
      {coil()}
      <path d="M7 18h10" />
    </>
  ),
  "principal:fuses": fuse(),
  "principal:sumr": (
    <>
      <path d="M3 8h2.2l1-2 2 4 2-4 1 2H14" />
      <path d="M3 16h2.2l1-2 2 4 2-4 1 2H14" />
      <path d="M16.5 12h4" />
    </>
  ),
  "principal:sumc": (
    <>
      <path d="M5 7h5M14 7h5M10 4.8v4.4M14 4.8v4.4" />
      <path d="M5 17h5M14 17h5M10 14.8v4.4M14 14.8v4.4" />
    </>
  ),
  "principal:reson": (
    <>
      {coil()}
      <path d="M8 18h8" />
    </>
  ),
  "principal:vdiv": (
    <>
      <path d="M12 4v3" />
      <path d="M8 7h8l-1.2 3H9.2z" />
      <path d="M12 10v3" />
      <path d="M8 13h8l-1.2 3H9.2z" />
      <path d="M12 16v4" />
    </>
  ),
  "principal:idiv": (
    <>
      <path d="M4 12h4" />
      <path d="M8 8.5h8v7H8z" />
      <path d="M16 12h4" />
      <path d="M12 8.5v7" />
    </>
  ),
  "principal:zener": (
    <>
      <path d="M4 12h5" />
      <path d="M9 7.5v9l7-4.5z" />
      <path d="M16 7.5v9M16 7.5h2M16 16.5h-2" />
    </>
  ),
  "principal:rdrop": (
    <>
      {resistor()}
      <path d="M12 16.5v3" />
    </>
  ),
  "principal:led": (
    <>
      <path d="M8 14.5 12 6.5l4 8H8z" />
      <path d="M12 14.5v4" />
      <path d="M16.5 6.5 19 4M17.8 9.2 20.5 8" />
    </>
  ),
  "principal:batt": (
    <>
      <rect x="4" y="8" width="14" height="8" rx="1.2" />
      <path d="M18 10.5h2v3h-2" />
      <path d="M7 12h3M8.5 10.5v3" />
    </>
  ),
  "principal:xfmr": transformer(),
  "principal:ant": (
    <>
      <path d="M12 20V8" />
      <path d="M7 8h10" />
      <path d="M8.5 5.5 12 8l3.5-2.5" />
    </>
  ),
  "principal:cctv": (
    <>
      <rect x="4" y="8" width="11" height="8" rx="1.2" />
      <path d="M15 10.5 20 8v8l-5-2.5" />
    </>
  ),
  "principal:sensor": (
    <>
      <path d="M9 4.5h6v8.5a3 3 0 1 1-6 0z" />
      <path d="M12 7.5v6.2" />
    </>
  ),
  "principal:analog": (
    <>
      <path d="M4 16.5h16" />
      <path d="M4 16.5 10 8l4 5 6-7" />
    </>
  ),
  "principal:joule": (
    <>
      <path d="M8 16.5c0-3 1.4-4 1.4-6.2S8 7 8 7" />
      <path d="M12 17.5c0-3.4 1.6-4.4 1.6-6.8S12 7.2 12 7.2" />
      <path d="M16 16.5c0-3 1.4-4 1.4-6.2S16 7 16 7" />
    </>
  ),
  "principal:spd": (
    <>
      <path d="M12 3.8 6.5 13h4.2L9.2 20.2 17.5 10h-4.2L12 3.8z" />
    </>
  ),
  "principal:emerg": (
    <>
      <path d="M8 14.5a4 4 0 1 1 8 0c0 2-1.4 3-1.4 4.2h-5.2C9.4 17.5 8 16.5 8 14.5z" />
      <path d="M12 4.2v1.8M6.2 7.2l1.3 1.3M17.8 7.2l-1.3 1.3" />
    </>
  ),

  "motor:mi": (
    <>
      <path d="M3.5 12h3.2l1.8-5 3.4 10 1.8-5H20.5" />
      <circle cx="18.2" cy="6.2" r="2.2" />
    </>
  ),
  "motor:mp": (
    <>
      <path d="M4 16.5h16" />
      <path d="M5 16.5c1.6-7 3.2-7 4.8 0s3.2 7 4.8 0 3.2-7 4.4 0" />
      <circle cx="18.4" cy="6" r="2.1" />
    </>
  ),
  "motor:mu": (
    <>
      {meter()}
      <path d="M18.6 5.2h2.2v2.4h-2.2" />
    </>
  ),
  "motor:mpf": (
    <>
      <path d="M5 18.5 18.5 6" />
      <path d="M5 18.5h8" />
      <path d="M8.2 18.5a4 4 0 0 1 2.2-3.4" />
      <circle cx="6.2" cy="6.2" r="2" />
    </>
  ),
  "motor:meta": (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 12 16.2 8.4" />
      <path d="M8 16.2h8" />
    </>
  ),
  "motor:m31": (
    <>
      {motor()}
      <path d="M4 5.2c1.4-2 2.6-2 4 0" />
      <path d="M14.5 5.2h5" />
    </>
  ),
  "motor:mrun": (
    <>
      {capacitor()}
      <circle cx="18.4" cy="6" r="2.1" />
    </>
  ),
  "motor:mspd": (
    <>
      <circle cx="12" cy="13" r="6.4" />
      <path d="M12 13 16 9.4" />
      <path d="M7.2 13h1.4M15.4 13h1.4M12 8v1.4" />
    </>
  ),
  "motor:mslip": (
    <>
      <path d="M5 8h14" />
      <path d="M5 16h9" />
      <path d="M16.5 16h2.5" />
      <path d="M14 12h5" />
    </>
  ),
  "motor:mtq": (
    <>
      <circle cx="11" cy="12" r="3.2" />
      <path d="M11 5.4v2M11 16.6v2M4.6 12h2M15.4 12h2" />
      <path d="M16.6 7.4c1.8 1.2 2.8 3 3 5" />
    </>
  ),
  "motor:mnec": (
    <>
      {table()}
      <circle cx="18.6" cy="6" r="2" />
    </>
  ),
  "motor:m6": (
    <>
      <circle cx="8" cy="8" r="1.3" />
      <circle cx="12" cy="8" r="1.3" />
      <circle cx="16" cy="8" r="1.3" />
      <circle cx="8" cy="16" r="1.3" />
      <circle cx="12" cy="16" r="1.3" />
      <circle cx="16" cy="16" r="1.3" />
    </>
  ),
  "motor:m9": (
    <>
      <circle cx="7" cy="7" r="1.15" />
      <circle cx="12" cy="7" r="1.15" />
      <circle cx="17" cy="7" r="1.15" />
      <circle cx="7" cy="12" r="1.15" />
      <circle cx="12" cy="12" r="1.15" />
      <circle cx="17" cy="12" r="1.15" />
      <circle cx="7" cy="17" r="1.15" />
      <circle cx="12" cy="17" r="1.15" />
      <circle cx="17" cy="17" r="1.15" />
    </>
  ),
  "motor:m12": (
    <>
      <rect x="4.5" y="5" width="15" height="14" rx="1.4" />
      <path d="M8 8.5h.01M12 8.5h.01M16 8.5h.01M8 12h.01M12 12h.01M16 12h.01M8 15.5h.01M12 15.5h.01M16 15.5h.01" />
    </>
  ),
  "motor:mconn": (
    <>
      {motor()}
      <path d="M3.4 11.2h1.8M18.8 11.2H21" />
    </>
  ),
  "motor:mmark": (
    <>
      <rect x="5" y="5" width="14" height="14" rx="1.4" />
      <path d="M8 9h8M8 12h8M8 15h5" />
    </>
  ),
  "motor:mins": (
    <>
      <path d="M10 4.5h4v9.2a3.2 3.2 0 1 1-4 0z" />
      <path d="M12 8v6" />
      <circle cx="18.2" cy="6.2" r="2" />
    </>
  ),

  "conversion:yd": (
    <>
      <path d="M12 5.5 18.5 17H5.5z" />
      <path d="M12 12v5.2M12 12 8.2 16.4M12 12l3.8 4.4" />
    </>
  ),
  "conversion:cpow": (
    <>
      <path d="M5 8h9l-2-2M19 16H10l2 2" />
    </>
  ),
  "conversion:awgt": (
    <>
      {table()}
      <path d="M12.2 11.4h4.2" />
    </>
  ),
  "conversion:swg": (
    <>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="12" cy="12" r="1.5" />
    </>
  ),
  "conversion:imp": (
    <>
      <path d="M5 8h6v8H5zM13 8h6v8h-6z" />
      <path d="M11 12h2" />
    </>
  ),
  "conversion:csec": cable(),
  "conversion:clen": (
    <>
      <path d="M4 12h16" />
      <path d="M4 9.5v5M20 9.5v5" />
    </>
  ),
  "conversion:crms": (
    <>
      <path d="M3.5 12c2-6 3.5-6 5.5 0s3.5 6 5.5 0 3.5-6 5.5 0" />
      <path d="M4 18h16" />
    </>
  ),
  "conversion:ctrig": (
    <>
      <path d="M5 18.5 18 6" />
      <path d="M5 18.5h10" />
      <path d="M5 18.5V8" />
    </>
  ),
  "conversion:cene": (
    <>
      <path d="M13 3.8 7 13h4.2L9.4 20.2 17.2 10H13z" />
    </>
  ),
  "conversion:ctemp": (
    <>
      <path d="M10 4.5h4v9a3.2 3.2 0 1 1-4 0z" />
      <path d="M16.5 7h3M16.5 10h2" />
    </>
  ),
  "conversion:cpre": (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 12 16 8.5" />
      <path d="M12 5.2v1.4" />
    </>
  ),
  "conversion:cah": (
    <>
      <rect x="4" y="8" width="10" height="8" rx="1" />
      <path d="M14 10.5h1.6v3H14" />
      <path d="M17.5 8.5v7" />
    </>
  ),
  "conversion:cvar": capacitor(),
  "conversion:cgau": (
    <>
      <path d="M7 7.5c2 0 2 9 0 9" />
      <path d="M17 7.5c-2 0-2 9 0 9" />
      <path d="M10 12h4" />
    </>
  ),
  "conversion:crpm": (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 12 16 9" />
      <path d="M12 5.5v1.5" />
    </>
  ),
  "conversion:cang": (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 12h5" />
      <path d="M12 12V7.5" />
    </>
  ),
  "conversion:ctor": (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5.2v2.2M12 16.6v2.2M5.2 12h2.2M16.6 12h2.2" />
      <path d="M16.8 7.2c1.4 1 2.2 2.4 2.4 4" />
    </>
  ),
  "conversion:cbyt": (
    <>
      <rect x="5" y="6" width="14" height="12" rx="1.4" />
      <path d="M8 10h3M8 14h8" />
    </>
  ),
  "conversion:cdeg": (
    <>
      <path d="M5 18.5h14" />
      <path d="M5 18.5 16 7" />
      <circle cx="16.6" cy="6.4" r="1.2" />
    </>
  ),
  "conversion:cvolt": (
    <>
      <path d="M5 8h9l-2-2M19 16H10l2 2" />
      <path d="M12 10.5v3" />
    </>
  ),
  "conversion:camp": (
    <>
      <path d="M5 8h9l-2-2M19 16H10l2 2" />
      <path d="M8 12h8" />
    </>
  ),
  "conversion:cres": (
    <>
      {resistor()}
      <path d="M5 18h14" />
    </>
  ),

  "recursos:rfuse": fuse(),
  "recursos:rul": (
    <>
      {fuse()}
      <path d="M8 6.5h8" />
    </>
  ),
  "recursos:rval": (
    <>
      {resistor()}
      <path d="M6 18h12" />
    </>
  ),
  "recursos:rcurve": (
    <>
      <path d="M5 18.5V6" />
      <path d="M5 18.5h14" />
      <path d="M6.5 16c3-1 4-8 6-8s2 6 6 7" />
    </>
  ),
  "recursos:rx": (
    <>
      {cable()}
      <path d="M4 4.5h4" />
    </>
  ),
  "recursos:rrho": (
    <>
      <path d="M7 6.5h10v11H7z" />
      <path d="M9.5 10h5M9.5 14h5" />
    </>
  ),
  "recursos:rdrop": (
    <>
      {table()}
      <path d="M12 16.5v-3" />
    </>
  ),
  "recursos:rdim": (
    <>
      {cable()}
      <path d="M4 20h16" />
    </>
  ),
  "recursos:rsys": ground(),
  "recursos:rip": (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <path d="M9 12h6" />
    </>
  ),
  "recursos:ratex": (
    <>
      <path d="M12 4.5 19 18H5z" />
      <path d="M12 10v4M12 16.2h.01" />
    </>
  ),
  "recursos:rcls": (
    <>
      <rect x="6" y="5" width="12" height="14" rx="1.4" />
      <path d="M9 9h6M9 12.5h6M9 16h4" />
    </>
  ),
  "recursos:rcctv": (
    <>
      <rect x="4.5" y="6" width="15" height="10" rx="1.2" />
      <path d="M9 19h6" />
    </>
  ),
  "recursos:rtc": (
    <>
      <path d="M8 5.5c0 4 2 5 2 8.5a2 2 0 1 0 4 0c0-3.5 2-4.5 2-8.5" />
      <path d="M8 5.5h8" />
    </>
  ),
  "recursos:ransi": table(),
  "recursos:racr": (
    <>
      <path d="M6 7h12M6 12h8M6 17h10" />
    </>
  ),
  "recursos:rsym": (
    <>
      <path d="M5 12h14" />
      <circle cx="12" cy="12" r="2.2" />
    </>
  ),
  "recursos:rworld": (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M5 12h14M12 5c2.2 2.2 2.2 11.8 0 14M12 5c-2.2 2.2-2.2 11.8 0 14" />
    </>
  ),
  "recursos:rsock": plug(),
  "recursos:r60320": (
    <>
      {plug()}
      <path d="M8 19h8" />
    </>
  ),
  "recursos:r60309": (
    <>
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="9.2" r="1" />
      <circle cx="9.4" cy="14" r="1" />
      <circle cx="14.6" cy="14" r="1" />
    </>
  ),
  "recursos:rnema": (
    <>
      <rect x="6" y="5" width="12" height="14" rx="2" />
      <path d="M10 9v3M14 9v3M12 14.5v2" />
    </>
  ),
  "recursos:rev": (
    <>
      <path d="M5 15.5h14l-1.4-5H6.4z" />
      <circle cx="8" cy="16.8" r="1.3" />
      <circle cx="16" cy="16.8" r="1.3" />
      <path d="M12 6.5v3" />
    </>
  ),
  "recursos:rcol": (
    <>
      <path d="M6 6.5v11M10 6.5v11M14 6.5v11M18 6.5v11" />
    </>
  ),
  "recursos:rsi": (
    <>
      <path d="M6 16.5 12 6.5l6 10" />
      <path d="M8.4 13.2h7.2" />
    </>
  ),
  "recursos:runit": (
    <>
      <path d="M5 8h14M5 12h10M5 16h12" />
    </>
  ),
  "recursos:rpipe": (
    <>
      <path d="M4 9.5h10a3 3 0 0 1 0 6H8" />
      <path d="M4 8v8" />
    </>
  ),

  "patillaje:pin1": (
    <>
      <path d="M6 8h12v7.5H6z" />
      <path d="M8 15.5v2M10.2 15.5v2M12.4 15.5v2M14.6 15.5v2M16.8 15.5v2" />
    </>
  ),
  "patillaje:pin2": (
    <>
      <path d="M6 8h12v7.5H6z" />
      <path d="M12 4.5v2.2" />
      <path d="M8 15.5v2M16 15.5v2" />
    </>
  ),
  "patillaje:pin3": (
    <>
      <path d="M8 8.5h8v6.5H8z" />
      <path d="M10 15v2.2M14 15v2.2" />
    </>
  ),
  "patillaje:pin4": (
    <>
      <path d="M3.8 8h16.4v8H3.8z" />
      <path d="M6 11h12M6 13.4h12" />
    </>
  ),
  "patillaje:pin5": (
    <>
      <path d="M8 5.5h8v5H8z" />
      <path d="M9.5 10.5v7h5v-7" />
    </>
  ),
  "patillaje:pin6": <path d="M5.2 9h13.6l-1.6 6.4H6.8z" />,
  "patillaje:pin7": (
    <>
      <path d="M5 8h14v8H5z" />
      <circle cx="9" cy="11" r="0.7" />
      <circle cx="12" cy="11" r="0.7" />
      <circle cx="15" cy="11" r="0.7" />
    </>
  ),
  "patillaje:pin8": <path d="M4 8h16v8H4zM7 8v8" />,
  "patillaje:pin9": (
    <>
      <path d="M6 8h12v8H6z" />
      <path d="M8.5 11h.01M12 11h.01M15.5 11h.01M10 14h.01M14 14h.01" />
    </>
  ),
  "patillaje:pin10": (
    <>
      <rect x="7" y="6" width="10" height="12" rx="1.2" />
      <path d="M10 9h4M10 12h4M10 15h4" />
    </>
  ),
  "patillaje:pin11": (
    <>
      <rect x="6" y="7" width="12" height="10" rx="1" />
      <path d="M9 10h.01M12 10h.01M15 10h.01M9 14h.01M15 14h.01" />
    </>
  ),
  "patillaje:pin12": <path d="M5 9h9v3h5v4H5z" />,
  "patillaje:pin13": (
    <>
      <rect x="8" y="4.5" width="8" height="15" rx="2" />
      <path d="M10 8h4" />
    </>
  ),
  "patillaje:pin14": (
    <>
      <rect x="4" y="8" width="16" height="8" rx="1" />
      <path d="M7 12h10" />
    </>
  ),
  "patillaje:pin15": <path d="M5 8h11l3 3v5H5z" />,
  "patillaje:pin16": (
    <>
      <circle cx="12" cy="12" r="6.2" />
      <circle cx="12" cy="9.4" r="0.8" />
      <circle cx="9.6" cy="13.4" r="0.8" />
      <circle cx="14.4" cy="13.4" r="0.8" />
    </>
  ),
  "patillaje:pin17": (
    <>
      <path d="M6 7.5c2 2 2 7 0 9" />
      <path d="M10 6.5c2.4 2.4 2.4 8.6 0 11" />
      <path d="M14 6.5c2.4 2.4 2.4 8.6 0 11" />
      <path d="M18 7.5c2 2 2 7 0 9" />
    </>
  ),
  "patillaje:pin18": (
    <>
      <path d="M8 14 12 6.5 16 14H8z" />
      <path d="M12 14v4.5" />
    </>
  ),
  "patillaje:pin19": (
    <>
      <rect x="5" y="5" width="14" height="14" rx="1.4" />
      <path d="M8 8h.01M12 8h.01M16 8h.01M8 16h.01M12 16h.01M16 16h.01" />
    </>
  ),
  "patillaje:pin20": (
    <>
      <rect x="4.5" y="7" width="15" height="10" rx="1.2" />
      <path d="M8 12h8" />
    </>
  ),
  "patillaje:pin21": <path d="M5 8h14l-2 8H7z" />,
  "patillaje:pin22": (
    <>
      <circle cx="12" cy="12" r="6.2" />
      <circle cx="12" cy="9" r="0.9" />
      <circle cx="9.5" cy="14" r="0.9" />
      <circle cx="14.5" cy="14" r="0.9" />
    </>
  ),
  "patillaje:pin23": (
    <>
      <circle cx="12" cy="12" r="6.2" />
      <path d="M9 10.2h.01M12 9h.01M15 10.2h.01M10 14.2h.01M14 14.2h.01" />
    </>
  ),
  "patillaje:pin24": (
    <>
      <path d="M8 5.5h3v8.5a2.5 2.5 0 1 0 2 0V5.5h3" />
      <path d="M12 16.5v3" />
    </>
  ),
  "patillaje:pin25": (
    <>
      <circle cx="12" cy="12" r="5.5" />
      <circle cx="12" cy="12" r="1.6" />
    </>
  ),
  "patillaje:pin26": (
    <>
      <rect x="5" y="8" width="14" height="8" rx="1.2" />
      <path d="M12 5.5v2.5" />
    </>
  ),
  "patillaje:pin27": (
    <>
      <path d="M7 4.5h7l3 3V19.5H7z" />
      <path d="M14 4.5V8h3" />
    </>
  ),
  "patillaje:pin28": (
    <>
      <path d="M8 4.5h6l2 2V19.5H8z" />
      <path d="M10 9h4M10 12h4" />
    </>
  ),
  "patillaje:pin29": (
    <>
      <rect x="4" y="7" width="16" height="10" rx="1" />
      <path d="M7 10.5h10M7 13.5h10" />
    </>
  ),
  "patillaje:pin30": (
    <>
      <circle cx="12" cy="12" r="6.2" />
      <path d="M12 8.2v7.6M8.2 12h7.6" />
    </>
  ),
}

const FORMULA_OF: Record<string, string> = {
  f01: "principal:resistance",
  f02: "principal:resistance",
  f03: "principal:current",
  f04: "principal:current",
  f05: "principal:voltage",
  f06: "principal:resistance",
  f07: "principal:impedance",
  f08: "principal:active",
  f09: "principal:reactive",
  f10: "principal:apparent",
  f11: "principal:pf",
  f12: "principal:sizing",
  f13: "principal:coord",
  f14: "principal:drop",
  f15: "principal:lmax",
  f16: "principal:lisc",
  f17: "principal:bus",
  f18: "principal:devices",
  f19: "principal:scable",
  f20: "principal:k2s2",
  f21: "principal:loss",
  f22: "principal:ctemp",
  f23: "principal:rxz",
  f24: "principal:neut",
  f25: "recursos:rrho",
  f26: "principal:ib",
  f27: "principal:reactance",
  f28: "principal:zrx",
  f29: "principal:pfc",
  f30: "principal:trqc",
  f31: "principal:capu",
  f32: "principal:earth",
  f33: "principal:scp",
  f34: "principal:sct",
  f35: "principal:scmin",
  f36: "principal:dist",
  f37: "principal:sumr",
  f38: "principal:sumc",
  f39: "principal:rcode",
  f40: "principal:lcode",
  f41: "principal:reson",
  f42: "conversion:cang",
  f43: "principal:vdiv",
  f44: "principal:idiv",
  f45: "principal:zener",
  f46: "principal:rdrop",
  f47: "principal:xfmr",
  f48: "principal:ant",
  f49: "principal:batt",
  f50: "principal:joule",
  f51: "principal:sensor",
  f52: "principal:spd",
  f53: "motor:m31",
  f54: "motor:mrun",
  f55: "motor:meta",
  f56: "motor:mspd",
  f57: "motor:mslip",
  f58: "motor:mtq",
  f59: "conversion:ctrig",
  f60: "conversion:yd",
  f61: "conversion:csec",
  f62: "conversion:crms",
  f63: "conversion:ctemp",
  f64: "conversion:cah",
  f65: "conversion:cvar",
  f66: "conversion:crpm",
  f67: "conversion:cdeg",
}

export function iconKey(section: string, id: string) {
  if (id.includes(":")) {
    const [sec, real] = id.split(":")
    return `${sec}:${real}`
  }
  if (section === "formulario") return FORMULA_OF[id] ?? `formulario:${id}`
  return `${section}:${id}`
}

export function hasIcon(section: string, id: string) {
  return iconKey(section, id) in ICONS
}

export function ToolIcon({ section, id }: { section: string; id: string }) {
  const key = iconKey(section, id)
  const drawing = ICONS[key] ?? formula()
  return (
    <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true" data-icon={key} {...stroke}>
      {drawing}
    </svg>
  )
}
