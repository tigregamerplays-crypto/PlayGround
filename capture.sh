#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CAPTURE_URL="${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
CAPTURE_DIR="${CAPTURE_DIR:?Set CAPTURE_DIR to the evidence output directory.}"
export CAPTURE_URL CAPTURE_DIR

run_timed() {
  /usr/bin/time -p "$@"
}

run_timed mkdir -p "$CAPTURE_DIR"
run_timed node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
const { chromium } = require('playwright')
const config = JSON.parse(readFileSync(join(runtime, 'linux.json'), 'utf8'))
process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
const target = new URL(process.env.CAPTURE_URL)
const transient = error => Object.assign(error, { exitCode: 75 })
let browser

try {
  // Use the worker's installed Chromium build and its headed Xvfb display.
  const launchOptions = { ...config.browser.launchOptions }
  delete launchOptions.channel
  browser = await chromium.launch({ ...launchOptions, timeout: 30000 }).catch(error => { throw transient(error) })

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
      .catch(error => { throw transient(error) })
    page.setDefaultTimeout(30000)
    const renderErrors = []
    page.on('pageerror', error => renderErrors.push(error.message))

    let response
    try {
      response = await page.goto(target.href, { waitUntil: 'domcontentloaded', timeout: 45000 })
    } catch (error) {
      await page.close().catch(() => {})
      throw transient(error)
    }
    if (!response?.ok()) {
      const status = response?.status()
      await page.close().catch(() => {})
      if (!response || status === 408 || status === 429 || status >= 500) {
        throw Object.assign(new Error(`Temporary navigation failure: HTTP ${status ?? 'no response'} for ${target.href}`), { exitCode: 75 })
      }
      throw new Error(`Preview returned HTTP ${status} for ${target.href}`)
    }

    try {
      await page.locator('#play').waitFor({ state: 'visible', timeout: 30000 })
      await page.locator('#play').click({ timeout: 10000 })
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas')
        const overlay = document.querySelector('#start')
        return !!canvas && canvas.clientWidth > 0 && canvas.clientHeight > 0 && overlay?.style.display === 'none'
      }, undefined, { timeout: 45000 })
      await page.waitForTimeout(1200)

      const state = await page.evaluate(() => ({
        title: document.title,
        canvasCount: document.querySelectorAll('canvas').length,
        canvasSize: document.querySelector('canvas')?.getBoundingClientRect().toJSON(),
        overlayHidden: getComputedStyle(document.querySelector('#start')).display === 'none',
        status: document.querySelector('#statusTitle')?.textContent?.trim(),
        weapon: document.querySelector('#weapon-name')?.textContent?.trim(),
      }))
      if (!state.canvasCount || state.canvasSize.width < width * 0.9 || !state.overlayHidden || !state.status || !state.weapon) {
        throw new Error(`Rendered game checks failed for ${name}: ${JSON.stringify(state)}`)
      }
      if (renderErrors.length) throw new Error(`Browser rendering error on ${name}: ${renderErrors.join('; ')}`)

      await page.screenshot({ path: join(process.env.CAPTURE_DIR, `final-${name}.png`), timeout: 30000 })
      console.log(`Captured ${name} (${width}x${height}) from ${target.href}: ${state.status}, ${state.weapon}`)
    } catch (error) {
      await page.close().catch(() => {})
      if (error.name === 'TimeoutError' && !browser?.isConnected()) throw transient(error)
      throw error
    }
    await page.close()
  }
} catch (error) {
  console.error(error)
  process.exitCode = error.exitCode || 1
} finally {
  await browser?.close().catch(error => {
    console.error(error)
    process.exitCode ||= 75
  })
}
NODE
