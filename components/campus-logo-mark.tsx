import Image from "next/image";

export function CampusLogoMark({
  className,
  size = 36,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <Image
      alt=""
      aria-hidden="true"
      className={className}
      height={size}
      src="/images/campus-logo-mark.png"
      width={size}
    />
  );
}
