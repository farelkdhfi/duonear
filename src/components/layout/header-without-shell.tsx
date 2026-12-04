import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import Link from "next/link";

interface HeaderProps {
    title: string
    text: string
    colorTitle?: string
}

export default function HeaderWithoutShell({
    title,
    text,
    colorTitle = 'text-white'
}: HeaderProps) {
  const featureText = useTranslations("featureUi");

    return (
        <div className="flex items-start justify-between gap-4">
            <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">{title}</p>
                <h1 className={`mt-1 text-[25px] font-medium leading-tight tracking-[-0.045em] ${colorTitle} sm:text-[29px]`}>
                    {text}
                </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <Link href="/dashboard" aria-label={featureText("backToDashboard")} className="flex size-9 items-center justify-center rounded-full border border-black/[0.05] bg-neutral-800 text-white shadow-sm transition-all duration-200 hover:bg-white hover:text-neutral-900 active:scale-95">
                    <X className="size-4" strokeWidth={1.8} />
                </Link>
            </div>
        </div>
    )
}