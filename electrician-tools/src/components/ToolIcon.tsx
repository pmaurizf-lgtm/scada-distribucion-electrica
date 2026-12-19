const PATHS: Record<string, string> = {
  sizing: "M5 18V8m5 10V5m5 13V9m5 9V6",
  coord: "M6 16h12M8 16V9h8v7M10 9V6h4v3",
  drop: "M12 4v10m0 0-3-3m3 3 3-3M6 19h12",
  current: "M4 12h4l2-5 4 10 2-5h4",
  voltage: "M7 7h10v10H7zM10 4v3m4-3v3m-4 10v3m4-3v3",
  active: "M5 16 12 5l7 11H5zm7-7v4",
  apparent: "M5 17V8h4v9H5zm5 0V5h4v12h-4zm5 0v-6h4v6h-4z",
  reactive: "M5 12c2-6 4-6 6 0s4 6 6 0",
  pf: "M12 5a7 7 0 1 1-6.2 3.7M12 12l4-3",
  resistance: "M4 12h3l1.5-3 3 6 3-6 1.5 3H20",
  impedance: "M12 5v14M5 12h14M8 8l8 8",
  lmax: "M4 12h16M7 9v6m10-6v6",
  lisc: "M12 4 6 14h5l-1 6 7-11h-5l0-5z",
  insulated: "M8 5h8v14H8zM10 8h4m-4 4h4m-4 4h4",
  mineral: "M7 7h10v10H7zM9 9h6v6H9z",
  bus: "M5 8h14M5 12h14M5 16h14",
  tray: "M4 8h16v3H4zm2 3v6m12-6v6M6 17h12",
  devices: "M8 6h8v12H8zM10 9h4M10 12h4",
  scable: "M12 4 5 18h14L12 4zm0 6v4m0 2h.01",
  k2s2: "M6 7h12v10H6zM9 10h6M9 14h4",
  ib: "M5 17 12 6l7 11",
  reactance: "M5 12c2-5 3-5 5 0s3 5 5 0 3-5 4 0",
  zrx: "M6 16 12 6l6 10M8 16h8",
  pfc: "M7 12a5 5 0 1 0 5-5M12 7v5l3 2",
}

export function ToolIcon({ id }: { id: string }) {
  return (
    <svg className="tool-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[id] ?? PATHS.sizing} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
