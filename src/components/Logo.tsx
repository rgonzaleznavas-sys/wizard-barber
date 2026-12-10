import Image from "next/image";

/** Logo con aura: aparece desde el humo, anillo de energía girando y pulso de luz */
export function Logo({ size = 160, className = "", aura = true }: { size?: number; className?: string; aura?: boolean }) {
  return (
    <div className={`relative ${aura ? "logo-summon" : ""} ${className}`} style={{ width: `min(${size}px, 52vw)`, height: `min(${size}px, 52vw)` }}>
      {aura && (
        <>
          <span aria-hidden className="logo-aura" />
          <span aria-hidden className="logo-aura logo-aura--slow" />
        </>
      )}
      <div className="logo-orb relative h-full w-full overflow-hidden rounded-full">
        <Image src="/logo.jpg" alt="Logo de la barbería" width={size} height={size} priority className="h-full w-full object-cover" />
        {aura && <span aria-hidden className="logo-shine" />}
      </div>
    </div>
  );
}
