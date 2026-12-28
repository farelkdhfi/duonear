'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { toBlob } from 'html-to-image'
import { useTranslations } from 'next-intl'
import { Download, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Notice } from '@/components/ui/notice'

const PIXEL_RATIO = 3

function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

interface ShareDialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  /** The name of the picture, without an extension. */
  fileName: string
  /** The text that goes along with the picture in the share menu. */
  text?: string
  /** The size of the card in CSS pixels. The picture is three times as large. */
  width: number
  height: number
  card: ReactNode
  /** Controls next to the card, such as the choice of colours. */
  children?: ReactNode
}

/** Shows a card and turns it into a picture to download or share. */
export function ShareDialog({ open, onClose, title, description, fileName, text, width, height, card, children }: ShareDialogProps) {
  const t = useTranslations('common.share')
  const cardRef = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle')

  useEffect(() => {
    if (!frame) return
    const observer = new ResizeObserver(() => setScale(Math.min(1, frame.clientWidth / width)))
    observer.observe(frame)
    return () => observer.disconnect()
  }, [frame, width])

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

  const share = () => withPicture(async (blob) => {
    const file = new File([blob], `${fileName}.png`, { type: 'image/png' })
    if (!navigator.canShare?.({ files: [file] })) return download(blob, `${fileName}.png`)
    // Closing the share menu also ends up here, and that is not a failure.
    await navigator.share({ files: [file], title, text }).catch(() => {})
  })

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={children ? 'lg' : 'sm'}
      footer={(
        <>
          <Button variant="quiet" disabled={status === 'busy'} onClick={() => withPicture((blob) => download(blob, `${fileName}.png`))}>
            <Download size={17} aria-hidden />
            {t('download')}
          </Button>
          <Button disabled={status === 'busy'} onClick={share}>
            <Share2 size={17} aria-hidden />
            {t(status === 'busy' ? 'processing' : 'share')}
          </Button>
        </>
      )}
    >
      <div className={children ? 'grid items-start gap-7 md:grid-cols-[minmax(0,340px)_1fr]' : ''}>
        <div ref={setFrame} className="mx-auto w-full overflow-hidden rounded-[24px]" style={{ maxWidth: Math.min(width, 340), height: height * scale }}>
          <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            <div ref={cardRef} style={{ width, height }}>{card}</div>
          </div>
        </div>
        {children && <div className="min-w-0">{children}</div>}
      </div>
      {status === 'failed' && <div className="mt-5"><Notice tone="error">{t('failed')}</Notice></div>}
    </Dialog>
  )
}
