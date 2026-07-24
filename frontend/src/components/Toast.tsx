export function Toast({ message }: { message: string }) {
  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 70,
        background: "var(--text)",
        color: "var(--bg)",
        fontSize: "13.5px",
        fontWeight: 600,
        padding: "11px 18px",
        borderRadius: "12px",
        boxShadow: "var(--shadow-lg)",
        animation: "sr-pop .2s both",
      }}
    >
      {message}
    </div>
  );
}
