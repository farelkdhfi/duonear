import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import id from '../../../../messages/id.json'
import { LandingPage } from './landing-page'

vi.mock('next/font/local', () => ({ default: () => ({ className: 'font' }) }))
vi.mock('@/i18n/actions', () => ({ setLocale: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }) }))
vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}))

const messages = { id, en }

function renderPage(locale: 'id' | 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="Asia/Jakarta">
      <LandingPage />
    </NextIntlClientProvider>,
  )
}

function keysOf(value: unknown, path = ''): string[] {
  if (typeof value !== 'object' || value === null) return [path]
  return Object.entries(value).flatMap(([key, child]) => keysOf(child, `${path}.${key}`))
}

beforeAll(() => {
  vi.stubGlobal('IntersectionObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  })
})

describe('landing page', () => {
  it('has the same texts in both languages', () => {
    expect(keysOf(en.landing)).toEqual(keysOf(id.landing))
  })

  it.each(['id', 'en'] as const)('shows every section in %s and works without WebGL', (locale) => {
    renderPage(locale)
    const { story, features, assistant, closing } = messages[locale].landing
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Love lives here.')
    for (const title of [features.title, features.countdown.title, assistant.title, closing.title]) {
      expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
    }
    expect(screen.getByAltText(story.hero.alt)).toBeInTheDocument()
  })

  it('sends every call to action to the login page', () => {
    renderPage('en')
    const names = [en.landing.signIn, en.landing.story.hero.cta]
    for (const name of names) {
      for (const link of screen.getAllByRole('link', { name })) expect(link).toHaveAttribute('href', '/login')
    }
    expect(screen.getAllByRole('link', { name: en.landing.closing.cta })).toHaveLength(2)
  })

  it.each(['id', 'en'] as const)('points to the features below in %s', (locale) => {
    const { container } = renderPage(locale)
    const hint = screen.getByRole('link', { name: messages[locale].landing.story.hero.scroll })
    expect(hint).toHaveAttribute('href', '#features')
    expect(container.querySelector('#features')).not.toBeNull()
  })

  it('keeps headlines that are not on screen out of the tab order', () => {
    renderPage('en')
    const { far, close, hero } = en.landing.story
    expect(screen.getByText(far.title).closest('[inert]')).not.toBeNull()
    expect(screen.getByText(close.title).closest('[inert]')).not.toBeNull()
    expect(screen.getByText(hero.body).closest('[inert]')).toBeNull()
  })

  it('unlocks the partner answer only after answering', async () => {
    renderPage('en')
    const { answer, locked, reveal } = en.landing.features.qna
    expect(screen.getByText(answer)).toHaveAttribute('aria-hidden', 'true')
    expect(screen.getByText(locked)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: reveal }))
    expect(screen.getByText(answer)).toHaveAttribute('aria-hidden', 'false')
    expect(screen.queryByText(locked)).not.toBeInTheDocument()
  })

  it('lets visitors try a mood', async () => {
    renderPage('en')
    const group = screen.getByRole('group', { name: en.landing.features.mood.title })
    const { happy, tired } = en.checkins.moods
    expect(within(group).getByRole('button', { name: happy })).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(within(group).getByRole('button', { name: tired }))
    expect(within(group).getByRole('button', { name: tired })).toHaveAttribute('aria-pressed', 'true')
    expect(within(group).getByRole('button', { name: happy })).toHaveAttribute('aria-pressed', 'false')
  })
})
