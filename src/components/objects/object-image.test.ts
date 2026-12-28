import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const component = readFileSync('src/components/objects/object-image.tsx', 'utf8')
const css = readFileSync('src/app/globals.css', 'utf8')

describe('ObjectImage', () => {
  // Tailwind drops keyframes inside @theme when no class uses them, and then the objects stand still.
  it.each([...new Set(component.match(/object-[a-z]+(?= [\d.]+s)/g))])('has the %s movement outside the theme', (name) => {
    expect(css).toMatch(new RegExp(`^@keyframes ${name} \\{`, 'm'))
  })
})
