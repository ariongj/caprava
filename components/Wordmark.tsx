import { site } from "@/lib/config";

// The brand name set in the display face. To use a drawn logo instead, return
// an <img> or inline <svg> here; every page picks it up.
export function Logo({ className }: { className?: string }) {
  return <span className={`wordmark-logo${className ? ` ${className}` : ""}`}>{site.name}</span>;
}

export function ProductName({ name }: { name: string }) {
  return <span className="product-wordmark">{name}</span>;
}
