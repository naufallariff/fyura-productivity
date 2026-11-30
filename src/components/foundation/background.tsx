export function WorkspaceBackground() {
  return (
    <div className="workspace-background" aria-hidden="true">
      <div className="ambient ambient--a" />
      <div className="ambient ambient--b" />
      <div className="ambient ambient--c" />
      <svg
        className="edge-orbits"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <circle cx="1390" cy="140" r="240" stroke="var(--aqua)" strokeWidth="26" opacity="0.14" />
        <circle cx="1390" cy="140" r="150" stroke="var(--lime)" strokeWidth="18" opacity="0.16" />
        <circle cx="180" cy="860" r="270" stroke="var(--violet)" strokeWidth="28" opacity="0.14" />
        <circle cx="180" cy="860" r="168" stroke="var(--pink)" strokeWidth="18" opacity="0.14" />
        <circle cx="880" cy="960" r="145" stroke="var(--blue)" strokeWidth="20" opacity="0.12" />
      </svg>
    </div>
  );
}
