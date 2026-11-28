export function WorkspaceBackground() {
  return (
    <div className="workspace-background" aria-hidden="true">
      <div className="ambient ambient--a" />
      <div className="ambient ambient--b" />
      <div className="ambient ambient--c" />
      <svg className="edge-ribbons" viewBox="0 0 1600 1100" preserveAspectRatio="none" fill="none">
        <path
          d="M-100 60C240 15 360 220 740 170M920 1110c260-160 490-50 800-150"
          stroke="var(--ribbon-a)"
        />
        <path
          d="M-100 80C240 35 360 240 740 190M920 1130c260-160 490-50 800-150"
          stroke="var(--ribbon-b)"
        />
        <path
          d="M-100 100C240 55 360 260 740 210M920 1150c260-160 490-50 800-150"
          stroke="var(--ribbon-c)"
        />
      </svg>
    </div>
  );
}
