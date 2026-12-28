'use client'

import { useCallback, useRef, useState, type ReactNode, type RefObject } from 'react'
import { toBlob } from 'html-to-image'
import { useTranslations } from 'next-intl'
import { Download, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

const PIXEL_RATIO = 3

export interface CardPicture {
  /** The name of the picture, without an extension. */
  fileName: string
  title: string
  /** The text that goes along with the picture in the share menu. */
  text?: string
  /** The size of the card in CSS pixels. The picture is three times as large. */
  width: number
  height: number
}

function save(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

/** Turns a card on the page into a picture to download or share. */
export function useCardPicture({ fileName, title, text, width, height }: CardPicture) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')

  async function withPicture(handle: (blob: Blob) => void | Promise<void>) {
    if (!cardRef.current) return
    setStatus('busy')
    try {
      await document.fonts.ready
      const blob = await toBlob(cardRef.current, { pixelRatio: PIXEL_RATIO, width, height, style: { transform: 'none', margin: '0' } })
      if (!blob) throw new Error('The card could not be drawn')
      await handle(blob)
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  const download = () => withPicture((blob) => save(blob, `${fileName}.png`))
  const share = () => withPicture(async (blob) => {
    const file = new File([blob], `${fileName}.png`, { type: 'image/png' })
    if (!navigator.canShare?.({ files: [file] })) return save(blob, `${fileName}.png`)
    // Closing the share menu also ends up here, and that is not a failure.
    await navigator.share({ files: [file], title, text }).catch(() => {})
  })
  return { cardRef, status, download, share }
}

/** Shows a card of a fixed size as large as the space allows. */
export function ScaledCard({ width, height, maxWidth = width, cardRef, className = '', children }: {
  width: number
  height: number
  maxWidth?: number
  cardRef?: RefObject<HTMLDivElement | null>
  className?: string
  children: ReactNode
}) {
  const [scale, setScale] = useState(1)
  const watch = useCallback((frame: HTMLDivElement | null) => {
    if (!frame) return
    const observer = new ResizeObserver(() => setScale(frame.clientWidth / width))
    observer.observe(frame)
    return () => observer.disconnect()
  }, [width])
  return (
    <div ref={watch} className={`w-full overflow-hidden ${className}`} style={{ maxWidth, aspectRatio: `${width} / ${height}` }}>
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <div ref={cardRef} style={{ width, height }}>{children}</div>
      </div>
    </div>
  )
}

export function PictureButtons({ picture: { status, download, share }, disabled = false }: { picture: ReturnType<typeof useCardPicture>; disabled?: boolean }) {
  const t = useTranslations('common.share')
  const isBusy = status === 'busy'
  return (
    <>
      <Button variant="quiet" disabled={disabled || isBusy} onClick={download}>
        <Download size={17} aria-hidden />
        {t('download')}
      </Button>
      <Button disabled={disabled || isBusy} onClick={share}>
        <Share2 size={17} aria-hidden />
        {t(isBusy ? 'processing' : 'share')}
      </Button>
    </>
  )
}
