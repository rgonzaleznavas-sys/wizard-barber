import Image from "next/image";

export function Logo({ size = 160, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`logo-orb overflow-hidden rounded-full ${className}`} style={{ width: size, height: size }}>
      <Image src="/logo.jpg" alt="Logo de la barbería" width={size} height={size} priority className="h-full w-full object-cover" />
    </div>
  );
}
