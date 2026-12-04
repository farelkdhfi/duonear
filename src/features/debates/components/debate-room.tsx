'use client'

import {
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useFormatter, useTimeZone, useTranslations, useLocale } from 'next-intl'

import { isSameZonedDay } from '@/lib/date'

import { getDebateErrorKey } from '../errors'

import DebateMessageBubble from './debate-message-bubble'
import DateSeparator from './date-separator'
import DebateIntro from './debate-intro'
import DebateComposer from './debate-composer'

import {
  useAutoFinalVerdict,
  useDebate,
  useDebateMessages,
  useRequestAiAnalysis,
  useResolveDebate,
} from '../queries'
import { AiPersona } from '../types'

import lembutAi from '@/assets/ai-persona/lembut-ai.png'
import formalAi from '@/assets/ai-persona/formal-ai.png'
import nyeletukAi from '@/assets/ai-persona/nyeletuk-ai.png'
import lebayAi from '@/assets/ai-persona/lebay-ai.png'
import AiMemoryPocket from './ai-memory-pocket'
import AiResponseOverlay from './ai-response-overlay'

interface DebateRoomProps {
  debateId: string
  relationshipId: string
  currentUserId: string
  members: Array<{
    user_id: string
    display_name: string | null
    username: string | null
    avatar_url?: string | null
  }>
}

type DebateMessage = ComponentProps<
  typeof DebateMessageBubble
>['message']

type EmoticonImage = typeof lembutAi

type Side = 'left' | 'right'

type Provider = 'auto' | 'openrouter' | 'groq'


const personaLabel: Record<
  AiPersona,
  {
    image: EmoticonImage
    button: string
  }
> = {
  formal: {
    image: formalAi,
    button: 'bg-primary text-secondary hover:bg-primary/80',
  },
  lembut: {
    image: lembutAi,
    button: 'bg-[#D68F9E] text-white hover:bg-pink-500',
  },
  kasar: {
    image: nyeletukAi,
    button: 'bg-[#C13131] text-white hover:bg-red-600',
  },
  lebay: {
    image: lebayAi,
    button: 'bg-[#7698C0] text-white hover:bg-blue-600',
  },
}

/* Aksen halus per sisi: kiri = warm clay, kanan = dusty slate */
const sideTone: Record<
  Side,
  { ring: string; dot: string; label: string }
> = {
  left: {
    ring: 'ring-[#b8967a]/80',
    dot: 'bg-[#b8967a]',
    label: 'text-[#a07d62]',
  },
  right: {
    ring: 'ring-[#8fa3b5]/90',
    dot: 'bg-[#8fa3b5]',
    label: 'text-[#6f8396]',
  },
}

/* Arah datangnya transisi konten bubble */
const slideFrom: Record<Side, string> = {
  left: '-14px',
  right: '14px',
}

function getMemberName(
  member:
    | {
      user_id: string
      display_name: string | null
      username: string | null
    }
    | undefined,
  fallback: string,
) {
  return member?.display_name ?? member?.username ?? fallback
}

function isSameDay(dateA: string, dateB: string) {
  return (
    new Date(dateA).toDateString() ===
    new Date(dateB).toDateString()
  )
}

function formatThoughtCount(count: number) {
  return `${count} ${count === 1 ? 'pesan sebelumnya' : 'pesan sebelumnya'}`
}

function formatTime(dateString: string) {

  return new Date(dateString).toLocaleTimeString(
    'id-ID',
    {
      hour: '2-digit',
      minute: '2-digit',
    },
  )
}

/* ===================================================== */
/* AI MEDIATOR (TOP) */
/* ===================================================== */

/* ===================================================== */
/* AI MEDIATOR (TOP) */
/* ===================================================== */

/* ===================================================== */
/* AI MEDIATOR (TOP) */
/* ===================================================== */

const providerValues: Provider[] = ['auto', 'openrouter', 'groq']

const providerNames = {
  openrouter: 'OpenRouter',
  groq: 'Groq',
} as const

type OrbitPlacement = 'top' | 'left' | 'right' | 'bottom'

/* posisi tiap slot di sekeliling avatar + arah munculnya */
const orbitPlacement: Record<
  OrbitPlacement,
  { position: string; origin: string; hidden: string }
> = {
  top: {
    position: 'bottom-full left-1/2 mb-3 -translate-x-1/2',
    origin: 'origin-bottom',
    hidden: 'translate-y-5',
  },
  left: {
    position: 'right-full top-1/2 mr-3 -translate-y-1/2',
    origin: 'origin-right',
    hidden: 'translate-x-5',
  },
  right: {
    position: 'left-full top-1/2 ml-3 -translate-y-1/2',
    origin: 'origin-left',
    hidden: '-translate-x-5',
  },
  bottom: {
    position: 'top-full left-1/2 mt-3 -translate-x-1/2',
    origin: 'origin-top',
    hidden: '-translate-y-5',
  },
}

function OrbitSlot({
  placement,
  visible,
  delay = 0,
  children,
}: {
  placement: OrbitPlacement
  visible: boolean
  delay?: number
  children: ReactNode
}) {
  const slot = orbitPlacement[placement]

  return (
    <div className={`absolute w-max ${slot.position}`}>
      <div
        className={[
          /* translate & scale ikut didaftarkan supaya jalan di Tailwind v3 maupun v4 */
          'transition-[transform,translate,scale,opacity,visibility] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          slot.origin,
          visible
            ? 'visible translate-x-0 translate-y-0 scale-100 opacity-100'
            : `invisible scale-50 opacity-0 ${slot.hidden}`,
        ].join(' ')}
        style={{
          transitionDelay: visible ? `${delay}ms` : '0ms',
        }}
      >
        {children}
      </div>
    </div>
  )
}

function MediatorStage({
  persona,
  isProcessing,
  onOpenHistory,
  canUseAi,
  canRequestAi,
  isRequestingAi,
  aiButtonTitle,
  provider,
  onProviderChange,
  onRequestAi,
  canResolve,
  isConfirmingResolve,
  isResolving,
  isResolveDisabled,
  onResolve,
  onCancelResolve,
  aiMessageCount,
}: {
  persona: {
    text: string
    image: EmoticonImage
    button: string
  }
  isProcessing: boolean
  /* dua prop ini tidak dipakai di UI baru, tetap ada supaya pemanggilan di DebateRoom tidak berubah */
  hasAiComment: boolean
  isPendingVerdict: boolean
  onOpenHistory: () => void
  canUseAi: boolean
  canRequestAi: boolean
  isRequestingAi: boolean
  aiButtonTitle?: string
  provider: Provider
  onProviderChange: (provider: Provider) => void
  onRequestAi: () => void
  canResolve: boolean
  isConfirmingResolve: boolean
  isResolving: boolean
  isResolveDisabled: boolean
  onResolve: () => void
  onCancelResolve: () => void
  /* opsional: jumlah pesan AI, untuk badge & disable "Lihat jawaban" */
  aiMessageCount?: number
}) {
  const t = useTranslations('debates.room.mediator')
  const tCommon = useTranslations('common')

  const [open, setOpen] = useState(false)
  const trayId = useId()

  /* konfirmasi hanya relevan selama diskusi masih bisa diakhiri */
  const confirming = isConfirmingResolve && canResolve

  /* saat konfirmasi, menu harus tetap terbuka */
  const expanded = open || confirming

  /* ---------- warna ring radar (ikut persona) ---------- */

  /* ambil class bg-* dari persona (hover:bg-* tidak ikut) */
  const personaBg = persona.button
    .split(' ')
    .find((c) => c.startsWith('bg-'))

  /* Formal = bg-primary, tidak kelihatan di latar yang sama, jadi pakai abu */
  const ringColor =
    !personaBg || personaBg === 'bg-primary'
      ? 'bg-neutral-300'
      : personaBg

  /* ---------- state tombol ---------- */

  const askBusy = isProcessing || isRequestingAi
  const askDisabled = isRequestingAi || !canRequestAi
  const historyEmpty = aiMessageCount === 0

  /* slot atas & bawah (Tanya AI + provider) */
  const showVertical = expanded && canUseAi && !confirming

  /* slot kiri & kanan (hilang saat konfirmasi, tombolnya pindah ke bawah teks) */
  const showSides = expanded && !confirming

  /* alasan sebuah tombol nonaktif, tampil sebagai teks (bukan tooltip) */
  const hint =
    canUseAi && askDisabled && aiButtonTitle
      ? aiButtonTitle
      : canResolve && isResolveDisabled
        ? t('hintWaitAi')
        : historyEmpty
          ? t('hintNoAi')
          : null

  /* ---------- handlers ---------- */

  const handleToggle = () => {
    if (expanded) {
      if (confirming) onCancelResolve()
      setOpen(false)
      return
    }

    setOpen(true)
  }

  const handleAsk = () => {
    onRequestAi()
    setOpen(false)
  }

  const handleHistory = () => {
    onOpenHistory()
    setOpen(false)
  }

  /* tombol: warna ikut persona (padding ditambah per pemakaian) */
  const pill = [
    'relative inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-[11px] font-medium shadow-md ring-1 ring-black/[0.05] transition-colors duration-300',
    'disabled:cursor-not-allowed disabled:opacity-40',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400',
    persona.button,
  ].join(' ')

  /* tombol "Batal": netral supaya beda dengan "Ya, akhiri" di semua persona */
  const quietPill = [
    'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-full bg-black/[0.06] text-[11px] font-medium text-description transition-colors duration-300 hover:bg-black/[0.1]',
    'disabled:cursor-not-allowed disabled:opacity-40',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-400',
  ].join(' ')

  return (
    <section className="relative flex w-full flex-col items-center">
      {/* 1. AVATAR + MENU YANG MENGELILINGINYA */}
      <div
        id={trayId}
        role="group"
        aria-label={t('menuLabel')}
        className={[
          'relative transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          showVertical ? 'pb-11 pt-12' : 'pb-0 pt-0',
        ].join(' ')}
      >
        <div className="relative size-20 sm:size-24">
          {/* RING RADAR: tanda "bisa diklik", memudar & hilang saat menu terbuka */}
          <div
            aria-hidden
            className={[
              'pointer-events-none absolute inset-0 transition-[opacity,visibility] duration-300 motion-reduce:hidden',
              expanded ? 'invisible opacity-0' : 'visible opacity-100',
            ].join(' ')}
          >
            {/* delay negatif: ring kedua langsung mulai di tengah siklus,
                jadi tidak ada lingkaran statis di awal */}
            {['0s', '-1.3s'].map((delay) => (
              <span
                key={delay}
                className={`absolute inset-0 animate-ping rounded-full opacity-50 ${ringColor}`}
                style={{
                  animationDuration: '2.6s',
                  animationDelay: delay,
                }}
              />
            ))}
          </div>

          {/* avatar = satu-satunya tombol buka / tutup menu */}
          <button
            type="button"
            onClick={handleToggle}
            aria-expanded={expanded}
            aria-controls={trayId}
            aria-label={expanded ? t('close') : t('open')}
            className="relative block size-full cursor-pointer rounded-full transition-transform duration-300 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-400"
          >
            <Image
              key={persona.text}
              src={persona.image}
              alt=""
              fill
              className=""
            />
          </button>

          {/* ATAS: Tanya AI */}
          <OrbitSlot placement="top" visible={showVertical}>
            <button
              type="button"
              onClick={handleAsk}
              disabled={askDisabled}
              className={`${pill} px-4`}
            >
              {askBusy && (
                <Loader2 size={12} className="animate-spin" />
              )}

              {askBusy ? t('asking') : t('ask')}
            </button>
          </OrbitSlot>

          {/* KIRI: Lihat jawaban */}
          <OrbitSlot placement="left" visible={showSides} delay={60}>
            <div className="relative">
              <button
                type="button"
                onClick={handleHistory}
                disabled={historyEmpty}
                className={`${pill} px-3.5`}
              >
                {t('history')}
              </button>

              {aiMessageCount ? (
                <span className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-neutral-900 px-1 text-[9px] font-semibold tabular-nums text-white">
                  {aiMessageCount}
                </span>
              ) : null}
            </div>
          </OrbitSlot>

          {/* KANAN: Akhiri diskusi */}
          <OrbitSlot
            placement="right"
            visible={showSides && canResolve}
            delay={120}
          >
            <button
              type="button"
              onClick={onResolve}
              disabled={isResolveDisabled}
              className={`${pill} px-3.5`}
            >
              {t('end')}
            </button>
          </OrbitSlot>

          {/* BAWAH: pilihan penyedia AI */}
          <OrbitSlot placement="bottom" visible={showVertical} delay={180}>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[10.5px] text-description">
                {t('providerLabel')}
              </span>

              <div
                role="radiogroup"
                aria-label={t('providerLabel')}
                className="flex rounded-full bg-neutral-200/60 p-0.5"
              >
                {providerValues.map((value) => {
                  const selected = provider === value

                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isProcessing}
                      onClick={() => onProviderChange(value)}
                      className={[
                        'h-6 rounded-full px-2.5 text-[10px] font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50',
                        selected
                          ? 'bg-primary text-secondary shadow-sm'
                          : 'text-description hover:text-secondary',
                      ].join(' ')}
                    >
                      {value === 'auto'
                        ? t('providerAuto')
                        : providerNames[value]}
                    </button>
                  )
                })}
              </div>
            </div>
          </OrbitSlot>
        </div>
      </div>

      {/* 2. LABEL PERSONA + HINT (mengecil & hilang saat menu terbuka) */}
      <div
        className={[
          'grid w-full mt-10 transition-[grid-template-rows,opacity,visibility] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
          expanded
            ? 'invisible grid-rows-[0fr] opacity-0'
            : 'visible grid-rows-[1fr] opacity-100',
        ].join(' ')}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex flex-col items-center pt-2">
            <p className="text-xs font-semibold text-secondary">
              {t('label', { persona: persona.text })}
            </p>

            <p className="mt-1 text-[10.5px] text-description">
              {t('tapHint')}
            </p>
          </div>
        </div>
      </div>

      {/* 3. KONFIRMASI AKHIRI DISKUSI: teks, lalu tombolnya di bawahnya */}
      {confirming ? (
        <div className="mt-2 flex max-w-[260px] animate-[debate-content-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] flex-col items-center motion-reduce:animate-none">
          <div role="status" className="text-center">
            <p className="text-[12px] font-semibold text-secondary">
              {t('confirmTitle')}
            </p>

            <p className="mt-1 text-[10.5px] leading-4 text-description">
              {t('confirmBody')}
            </p>
          </div>

          <div className="mt-3.5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onCancelResolve}
              disabled={isResolving}
              className={`${quietPill} px-5`}
            >
              {tCommon('cancel')}
            </button>

            <button
              type="button"
              onClick={onResolve}
              disabled={isResolving}
              className={`${pill} px-4 font-semibold`}
            >
              {isResolving && (
                <Loader2 size={12} className="animate-spin" />
              )}

              {t('confirmYes')}
            </button>
          </div>
        </div>
      ) : expanded && hint ? (
        /* 4. ALASAN TOMBOL NONAKTIF */
        <p
          key={hint}
          role="status"
          className="mt-2 max-w-[260px] animate-[debate-content-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] text-center text-[10.5px] leading-4 text-description motion-reduce:animate-none"
        >
          {hint}
        </p>
      ) : null}
    </section>
  )
}

/* ===================================================== */
/* PARTNER AVATAR */
/* ===================================================== */

function PartnerAvatar({
  name,
  image,
  avatarUrl,
  side,
  isActive,
  isDimmed,
  disabled,
  onSelect,
}: {
  name: string
  image: EmoticonImage
  avatarUrl?: string | null
  side: Side
  isActive: boolean
  isDimmed: boolean
  disabled: boolean
  onSelect: () => void
}) {
  const t = useTranslations('debates.room.partners')
  const tone = sideTone[side]

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={isActive}
      aria-label={t('showLatest', { name })}
      className="group relative flex flex-col items-center rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-400 disabled:cursor-default"
    >
      <span
        className={[
          'relative block size-[68px] rounded-full ring-offset-[5px] ring-offset-primary transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:size-[76px]',
          isActive
            ? `scale-100 ring-[1.5px] ${tone.ring}`
            : 'ring-1 ring-black/[0.06]',
          isDimmed
            ? 'scale-[0.9] opacity-55 saturate-[0.6] group-hover:opacity-90 group-hover:saturate-100'
            : '',
        ].join(' ')}
      >
        <span className="relative block size-full overflow-hidden rounded-full bg-primary">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            <Image
              src={image}
              alt=""
              fill
              sizes="76px"
              className="object-contain p-3"
            />
          )}
        </span>
      </span>

      <span className="mt-4 flex flex-col items-center gap-2">
        <span
          className={[
            'max-w-[110px] truncate text-[12px] font-medium tracking-[-0.01em] transition-colors duration-500',
            isActive
              ? 'text-secondary'
              : 'text-description',
          ].join(' ')}
        >
          {name}
        </span>

        <span
          className={[
            'size-1 rounded-full transition-all duration-500',
            tone.dot,
            isActive
              ? 'scale-100 opacity-100'
              : 'scale-0 opacity-0',
          ].join(' ')}
        />
      </span>
    </button>
  )
}

/* ===================================================== */
/* ACTIVE BUBBLE (SINGLE) */
/* ===================================================== */

function ActiveBubble({
  side,
  name,
  message,
  previousCount,
  emptyText,
  onOpenPocket,
}: {
  side: Side
  name: string
  message: DebateMessage | undefined
  previousCount: number
  emptyText: string
  onOpenPocket: () => void
}) {
  const t = useTranslations('debates.room.bubble')
  const format = useFormatter()
  const tone = sideTone[side]


  return (
    <div className="relative" aria-live="polite">
      {/* pointer yang meluncur ke avatar aktif */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-0 z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-l border-t border-black/[0.06] bg-primary transition-[left] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ left: side === 'left' ? '25%' : '75%' }}
      />

      <div className="relative overflow-hidden rounded-[1.75rem] border border-black/[0.06] bg-primary shadow-lg">
        <div
          key={`${side}-${message?.id ?? 'empty'}`}
          className="animate-[debate-content-in_0.6s_cubic-bezier(0.22,1,0.36,1)_both] p-6 motion-reduce:animate-none sm:p-8"
          style={
            {
              '--from-x': slideFrom[side],
            } as CSSProperties
          }
        >
          <div className="flex items-center justify-between gap-3">
            <p
              className={[
                'text-[9px] font-semibold uppercase',
                tone.label,
              ].join(' ')}
            >
              {name}
            </p>

            {message && (
              <span className="text-[10px] tabular-nums text-description">
                {format.dateTime(new Date(message.created_at), {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>

          {message ? (
            <p className="mt-5 whitespace-pre-line break-words  text-sm leading-[1.7] tracking-[-0.01em] text-secondary sm:text-[19px]">
              {message.content}
            </p>
          ) : (
            <p className="mt-5  text-sm leading-[1.7] text-description sm:text-[17px]">
              {emptyText}
            </p>
          )}

          {previousCount > 0 && (
            <div className="mt-7 border-t border-black/[0.05] pt-4">
              <button
                type="button"
                onClick={onOpenPocket}
                className="group/pocket inline-flex items-center gap-1.5 text-[10.5px] font-medium text-description transition-colors hover:text-secondary"
              >
                {t('previous', { count: previousCount })}

                <ArrowUpRight
                  size={12}
                  strokeWidth={1.8}
                  className="transition-transform duration-300 group-hover/pocket:-translate-y-px group-hover/pocket:translate-x-px"
                />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ===================================================== */
/* MEMORY POCKET */
/* ===================================================== */

function MemoryPocket({
  name,
  messages,
  currentUserId,
  onClose,
}: {
  name: string
  messages: DebateMessage[]
  currentUserId: string
  onClose: () => void
}) {
  const t = useTranslations('debates.room')
  const timeZone = useTimeZone()

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-neutral-950/20 p-2.5 backdrop-blur-[3px] xs:p-3 sm:items-center sm:p-6">
      <div className="relative flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-[1.6rem] border border-black/[0.06] bg-primary shadow-[0_30px_100px_rgba(0,0,0,0.18)] sm:max-h-[80vh] sm:rounded-[2rem]">
        <div className="absolute -right-20 -top-20 size-48 rounded-full bg-pink-300/[0.08] blur-[70px]" />

        <header className="relative z-10 flex shrink-0 items-center justify-between gap-4 border-b border-black/[0.05] px-4 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-description">
              {t('pocket.eyebrow')}
            </p>

            <h2 className="mt-1 truncate  text-[18px] tracking-[-0.02em] text-secondary sm:text-[20px]">
              {t('pocket.title', { name })}
            </h2>

            <p className="mt-1 text-[10px] text-description">
              {t('bubble.previous', { count: messages.length })}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-black/[0.05] bg-primary text-description transition hover:bg-neutral-900 hover:text-white sm:size-9"
            aria-label={t('pocket.close')}
          >
            <X size={13} strokeWidth={1.7} />
          </button>
        </header>

        <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 sm:px-7 sm:py-5">
          <div className="space-y-1">
            {messages.map((message, index) => {
              const previousMessage = messages[index - 1]

              const showDateSeparator =
                index === 0 ||
                !previousMessage ||
                !isSameZonedDay(
                  message.created_at,
                  previousMessage.created_at,
                  timeZone,
                )

              return (
                <div key={message.id}>
                  {showDateSeparator && (
                    <DateSeparator date={message.created_at} />
                  )}

                  <DebateMessageBubble
                    message={message}
                    currentUserId={currentUserId}
                    variant="history"
                  />
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ===================================================== */
/* MAIN */
/* ===================================================== */

export default function DebateRoom({
  debateId,
  relationshipId,
  currentUserId,
  members,
}: DebateRoomProps) {
  const locale = useLocale() === 'en' ? 'en' : 'id'
  const t = useTranslations('debates.room')
  const te = useTranslations('debates.errors')
  const tp = useTranslations('debates.personas')
  const tCommon = useTranslations('common')

  const [showIntro, setShowIntro] = useState(true)

  const [isConfirmingResolve, setIsConfirmingResolve] =
    useState(false)

  const [openPocket, setOpenPocket] = useState<
    string | null
  >(null)

  /* partner yang dipilih manual lewat klik avatar (null = ikuti pengirim terakhir) */
  const [focusedPartnerId, setFocusedPartnerId] =
    useState<string | null>(null)

  const [showAiMemory, setShowAiMemory] = useState(false)
  const [showAiOverlay, setShowAiOverlay] = useState(false)
  const [aiOverlayMessageId, setAiOverlayMessageId] =
    useState<string | null>(null)
  const [isAwaitingVerdict, setIsAwaitingVerdict] = useState(false)

  /* AI request (dipindah dari composer) */
  const [selectedProvider, setSelectedProvider] =
    useState<Provider>('auto')

  const [lastAiError, setLastAiError] = useState<{
    mode: 'comment' | 'final_verdict'
    provider?: 'openrouter' | 'groq'
  } | null>(null)

  const { data: debate } = useDebate(debateId)

  const { data: messages, isLoading } =
    useDebateMessages(debateId)

  const resolveDebateMutation =
    useResolveDebate(relationshipId)

  const requestAiMutation =
    useRequestAiAnalysis(debateId, locale)

  useAutoFinalVerdict(debateId, locale)

  const isAiProcessingStale =
    !!debate?.ai_processing_started_at &&
    Date.now() - new Date(debate.ai_processing_started_at).getTime() > 60_000

  const isAiProcessing =
    Boolean(debate?.ai_processing_requested_by) && !isAiProcessingStale

  const aiMessages = messages?.filter((m) => m.role === 'ai') ?? []

  const latestAiMessage = aiMessages.at(-1)

  const finalVerdictMessage = messages
    ?.filter((m) => m.role === 'ai' && m.is_final_verdict)
    .at(-1)

  const latestUserMessageId = messages
    ?.filter((m) => m.role === 'user')
    .at(-1)?.id

  useEffect(() => {
    if (isAiProcessing) {
      setShowAiOverlay(true)
      setAiOverlayMessageId(null)
    }
  }, [isAiProcessing])

  useEffect(() => {
    if (!isAiProcessing && latestAiMessage) {
      setAiOverlayMessageId(latestAiMessage.id)
    }
  }, [isAiProcessing, latestAiMessage?.id])

  useEffect(() => {
    if (finalVerdictMessage) {
      setAiOverlayMessageId(finalVerdictMessage.id)
    }
  }, [finalVerdictMessage?.id])

  /* ada pesan baru -> balon otomatis kembali mengikuti pengirim terbaru */
  useEffect(() => {
    setFocusedPartnerId(null)
  }, [latestUserMessageId])

  if (!debate) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2
          size={18}
          className="animate-spin text-description"
        />
      </div>
    )
  }

  const isRoomActive = debate.status === 'active'

  const personaName = tp(`${debate.ai_persona}.label`)

  const isPendingVerdict =
    debate.status === 'pending_verdict'

  const isWaitingForVerdict = isAwaitingVerdict && !finalVerdictMessage

  const isOverlayProcessing = isAiProcessing || isWaitingForVerdict
  const isOverlayPendingVerdict = isPendingVerdict || isWaitingForVerdict

  const aiRequester = isAiProcessing
    ? members.find(
      (member) =>
        member.user_id ===
        debate.ai_processing_requested_by,
    )
    : null

  const aiRequesterName =
    aiRequester?.display_name ??
    aiRequester?.username ??
    null

  const isAiRequestedByMe =
    debate.ai_processing_requested_by === currentUserId

  const userMessages =
    messages?.filter(
      (message) => message.role === 'user',
    ) ?? []

  const userMessageCount = userMessages.length

  const latestUserMessages = userMessages.reduce(
    (acc, message) => {
      if (!message.sender_id) {
        return acc
      }

      const existing = acc.get(message.sender_id)

      if (
        !existing ||
        new Date(message.created_at).getTime() >
        new Date(existing.created_at).getTime()
      ) {
        acc.set(message.sender_id, message)
      }

      return acc
    },
    new Map<string, DebateMessage>(),
  )

  const sortedMembers = [...members]

  const currentMember =
    sortedMembers.find(
      (member) => member.user_id === currentUserId,
    ) ?? sortedMembers[0]

  const otherMember =
    sortedMembers.find(
      (member) => member.user_id !== currentUserId,
    ) ?? sortedMembers[1]

  const partnerA = currentMember ?? {
    user_id: currentUserId,
    display_name: t('you'),
    username: null,
  }

  const partnerB = otherMember ?? {
    user_id: 'partner',
    display_name: t('partnerFallback'),
    username: null,
  }

  const partnerAName = getMemberName(partnerA, t('you'))
  const partnerBName = getMemberName(partnerB, t('partnerFallback'))

  const partnerAMessages = userMessages
    .filter(
      (message) => message.sender_id === partnerA.user_id,
    )
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime(),
    )

  const partnerBMessages = userMessages
    .filter(
      (message) => message.sender_id === partnerB.user_id,
    )
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime(),
    )

  const latestPartnerAMessage = latestUserMessages.get(
    partnerA.user_id,
  )

  const latestPartnerBMessage = latestUserMessages.get(
    partnerB.user_id,
  )

  const previousPartnerAMessages =
    partnerAMessages.slice(0, -1)

  const previousPartnerBMessages =
    partnerBMessages.slice(0, -1)

  const latestAiCommentMessage = messages
    ?.filter(
      (message) =>
        message.role === 'ai' && !message.is_final_verdict,
    )
    .at(-1)

  const lastUserMessage = userMessages.at(-1)

  const aiMemoryMessages = [...aiMessages].reverse()

  const overlayMessage = messages?.find(
    (message) => message.id === aiOverlayMessageId,
  )

  const hasNewMessageSinceLastAiComment =
    !latestAiCommentMessage ||
    !lastUserMessage ||
    new Date(lastUserMessage.created_at) >
    new Date(latestAiCommentMessage.created_at)

  const hasUserMessage = userMessageCount > 0

  const canRequestAiComment =
    hasUserMessage &&
    hasNewMessageSinceLastAiComment &&
    !isAiProcessing


  /* ---------- single active bubble ---------- */

  const hasMessages = Boolean(messages?.length)

  const activePartnerId =
    focusedPartnerId ??
    lastUserMessage?.sender_id ??
    partnerA.user_id

  const activeSide: Side =
    activePartnerId === partnerB.user_id
      ? 'right'
      : 'left'

  const activeMessage =
    activeSide === 'left'
      ? latestPartnerAMessage
      : latestPartnerBMessage

  const activePreviousCount =
    activeSide === 'left'
      ? previousPartnerAMessages.length
      : previousPartnerBMessages.length

  const activeDisplayName =
    activeSide === 'left' ? t('you') : partnerBName

  const activeEmptyText =
    activeSide === 'left'
      ? t('bubble.emptyYou')
      : t('bubble.emptyPartner', { name: partnerBName })

  const handleResolve = () => {
    if (!isConfirmingResolve) {
      setIsConfirmingResolve(true)
      return
    }

    setIsAwaitingVerdict(true)
    setShowAiOverlay(true)
    setAiOverlayMessageId(null)

    resolveDebateMutation.mutate(debateId, {
      onError: (error) => {
        alert(te(getDebateErrorKey(error)))
        setIsConfirmingResolve(false)
        setIsAwaitingVerdict(false)
        setShowAiOverlay(false)
      },
    })
  }

  /* ---------- AI request handlers ---------- */

  const handleRequestAiComment = () => {
    const providerParam =
      selectedProvider === 'auto'
        ? undefined
        : selectedProvider

    setLastAiError(null)

    requestAiMutation.mutate(
      {
        debateId,
        mode: 'comment',
        provider: providerParam,
      },
      {
        onError: () => {
          setLastAiError({
            mode: 'comment',
            provider: providerParam,
          })
        },
      },
    )
  }

  const handleRetryAiComment = () => {
    if (!lastAiError) return

    setLastAiError(null)

    requestAiMutation.mutate(
      {
        debateId,
        mode: lastAiError.mode,
        provider: lastAiError.provider,
      },
      {
        onError: () => {
          setLastAiError(lastAiError)
        },
      },
    )
  }

  const getAiButtonTooltip = () => {
    if (isAiProcessing) {
      return isAiRequestedByMe
        ? t('ai.waiting')
        : t('ai.requesting', {
          name: aiRequesterName ?? t('partnerFallback'),
        })
    }

    if (!hasUserMessage) {
      return t('ai.sendFirst')
    }

    if (!hasNewMessageSinceLastAiComment) {
      return t('ai.sendAgain')
    }

    return undefined
  }

  const pocketMessages =
    openPocket === partnerA.user_id
      ? previousPartnerAMessages
      : openPocket === partnerB.user_id
        ? previousPartnerBMessages
        : []

  const pocketName =
    openPocket === partnerA.user_id
      ? partnerAName
      : partnerBName

  return (
    <>
      {showIntro && (
        <DebateIntro
          title={debate.title}
          partnerAName={partnerAName}
          partnerBName={partnerBName}
          partnerAAvatarUrl={partnerA.avatar_url}
          partnerBAvatarUrl={partnerB.avatar_url}
          persona={debate.ai_persona}
          personaName={personaName}
          personaImage={personaLabel[debate.ai_persona].image}
          onComplete={() => setShowIntro(false)}
        />
      )}

      <style jsx global>{`
        @keyframes debate-ai-pulse {
          0%,
          100% {
            transform: scale(0.96);
            opacity: 0.65;
          }
          50% {
            transform: scale(1.08);
            opacity: 1;
          }
        }

        @keyframes debate-content-in {
          from {
            opacity: 0;
            transform: translate3d(var(--from-x, 0px), 6px, 0);
            filter: blur(5px);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
            filter: blur(0);
          }
        }
      `}</style>

      {/* ROOM SHELL */}

      <div className="fixed inset-0 z-20 flex flex-col overflow-hidden">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden border border-black/[0.055] bg-primary shadow-[0_28px_90px_-45px_rgba(0,0,0,0.22)] sm:rounded-[2rem] md:rounded-[2.4rem]">

          {/* HEADER */}
          <header className="relative z-30 flex min-h-[60px] shrink-0 items-center justify-between gap-3 border-b border-black/[0.045] px-3.5 py-3 sm:min-h-[68px] sm:px-7 sm:py-4">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <Link
                href="/debates"
                aria-label={t('backToList')}
                className="flex size-8 shrink-0 items-center justify-center rounded-full border border-black/[0.055] bg-primary/70 text-description transition-all hover:bg-neutral-900 hover:text-white"
              >
                <ArrowLeft size={13} strokeWidth={1.8} />
              </Link>

              <div className="min-w-0">
                <p className="max-w-[calc(100vw-130px)] truncate  text-[15px] tracking-[-0.015em] text-secondary sm:max-w-none sm:text-[16px]">
                  {debate.title}
                </p>
              </div>
            </div>
          </header>

          {/* STAGE */}

          <main className="relative z-10 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-8 sm:px-7 sm:py-10">
            {isLoading ? (
              <div className="flex min-h-[40vh] items-center justify-center">
                <Loader2
                  size={18}
                  className="animate-spin text-description"
                />
              </div>
            ) : (
              <div className="mx-auto flex min-h-full w-full max-w-[520px] flex-col justify-center">
                {/* 1. DUONEAR AI */}

                <MediatorStage
                  persona={{
                    ...personaLabel[debate.ai_persona],
                    text: personaName,
                  }}
                  isProcessing={isAiProcessing}
                  hasAiComment={Boolean(
                    latestAiCommentMessage,
                  )}
                  isPendingVerdict={isPendingVerdict}
                  onOpenHistory={() => setShowAiMemory(true)}
                  canUseAi={isRoomActive}
                  canRequestAi={canRequestAiComment}
                  isRequestingAi={requestAiMutation.isPending}
                  aiButtonTitle={getAiButtonTooltip()}
                  provider={selectedProvider}
                  onProviderChange={setSelectedProvider}
                  onRequestAi={handleRequestAiComment}
                  canResolve={isRoomActive && hasUserMessage}
                  isConfirmingResolve={isConfirmingResolve}
                  isResolving={resolveDebateMutation.isPending}
                  isResolveDisabled={isAiProcessing}
                  onResolve={handleResolve}
                  onCancelResolve={() =>
                    setIsConfirmingResolve(false)
                  }
                />

                {/* 2. PARTNERS (satu baris) */}

                <div
                  role="group"
                  aria-label={t('partners.groupLabel')}
                  className="relative mt-6"
                >
                  {/* konektor AI -> pasangan */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -top-6 left-1/2 h-[calc(1.5rem_+_34px)] w-px -translate-x-1/2 bg-gradient-to-b from-black/[0.03] to-black/[0.12] sm:h-[calc(1.5rem_+_38px)]"
                  />

                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-[calc(25%_+_50px)] right-[calc(25%_+_50px)] top-[34px] h-px bg-gradient-to-r from-black/[0.12] via-black/[0.05] to-black/[0.12] sm:top-[38px]"
                  />

                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-1/2 top-[34px] size-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-300 sm:top-[38px]"
                  />

                  <div className="relative grid grid-cols-2">
                    <PartnerAvatar
                      name={t('you')}
                      image={lembutAi}
                      avatarUrl={partnerA.avatar_url}
                      side="left"
                      isActive={
                        hasMessages && activeSide === 'left'
                      }
                      isDimmed={
                        hasMessages && activeSide !== 'left'
                      }
                      disabled={!hasMessages}
                      onSelect={() =>
                        setFocusedPartnerId(partnerA.user_id)
                      }
                    />

                    <PartnerAvatar
                      name={partnerBName}
                      image={formalAi}
                      avatarUrl={partnerB.avatar_url}
                      side="right"
                      isActive={
                        hasMessages && activeSide === 'right'
                      }
                      isDimmed={
                        hasMessages && activeSide !== 'right'
                      }
                      disabled={!hasMessages}
                      onSelect={() =>
                        setFocusedPartnerId(partnerB.user_id)
                      }
                    />
                  </div>
                </div>

                {/* 3. SINGLE ACTIVE BUBBLE */}

                <div className="mt-8">
                  {hasMessages ? (
                    <>
                      <ActiveBubble
                        side={activeSide}
                        name={activeDisplayName}
                        message={activeMessage}
                        previousCount={activePreviousCount}
                        emptyText={activeEmptyText}
                        onOpenPocket={() =>
                          setOpenPocket(
                            activeSide === 'left'
                              ? partnerA.user_id
                              : partnerB.user_id,
                          )
                        }
                      />

                      <p className="mt-5 text-center text-xs tracking-[0.02em] text-description">
                        {t('bubble.tapHint')}
                      </p>
                    </>
                  ) : (
                    <div className="px-4 text-center">
                      <h2 className=" text-[26px] text-secondary sm:text-[30px]">
                        {t('empty.title')}
                      </h2>

                      <p className="mx-auto mt-3 max-w-[300px] text-[12px] leading-6 text-description">
                        {t('empty.description')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </main>

          {/* AI ERROR */}

          {lastAiError && (
            <div className="relative z-30 shrink-0 border-t border-red-500/[0.08] bg-red-50/70 px-3.5 py-2.5 sm:px-7 sm:py-3">
              <div className="flex items-center justify-between gap-2 sm:gap-4">
                <p className="min-w-0 flex-1 truncate text-[9px] leading-5 text-red-500/80 sm:text-[10.5px]">
                  {te(
                    requestAiMutation.error
                      ? getDebateErrorKey(requestAiMutation.error)
                      : 'aiFailed',
                  )}
                </p>

                <button
                  type="button"
                  onClick={handleRetryAiComment}
                  className="flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1.5 text-[9px] font-semibold text-red-500 transition hover:bg-red-100/70 sm:px-2.5 sm:text-[10px]"
                >
                  <RefreshCw size={10} strokeWidth={1.8} />

                  <span className="hidden xs:inline">
                    {tCommon('tryAgain')}
                  </span>

                  <span className="xs:hidden">{t('ai.retryShort')}</span>
                </button>
              </div>
            </div>
          )}

          {/* COMPOSER */}

          <DebateComposer
            debateId={debateId}
            isRoomActive={isRoomActive}
            isPendingVerdict={isPendingVerdict}
            isAiProcessing={isAiProcessing}
            isAiRequestedByMe={isAiRequestedByMe}
            aiRequesterName={aiRequesterName}
            userMessageCount={userMessageCount}
            maxMessages={debate.max_messages}
            hasUserMessage={hasUserMessage}
            hasNewMessageSinceLastAiComment={
              hasNewMessageSinceLastAiComment
            }
            onMessageSent={() => setLastAiError(null)}
          />
        </div>
      </div>

      {/* MEMORY OVERLAY */}

      {openPocket && pocketMessages.length > 0 && (
        <MemoryPocket
          name={pocketName}
          messages={pocketMessages}
          currentUserId={currentUserId}
          onClose={() => setOpenPocket(null)}
        />
      )}

      {showAiMemory && aiMemoryMessages.length > 0 && (
        <AiMemoryPocket
          messages={aiMemoryMessages}
          persona={debate.ai_persona}
          onClose={() => setShowAiMemory(false)}
        />
      )}

      {showAiOverlay && (
        <AiResponseOverlay
          message={overlayMessage}
          isProcessing={isOverlayProcessing}
          isPendingVerdict={isOverlayPendingVerdict}
          persona={debate.ai_persona}
          personaName={personaName}
          personaImage={
            personaLabel[debate.ai_persona].image
          }
          requesterName={aiRequesterName}
          onClose={() => {
            setShowAiOverlay(false)
            setAiOverlayMessageId(null)
          }}
        />
      )}
    </>
  )
}