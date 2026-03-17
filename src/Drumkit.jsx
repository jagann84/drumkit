import { useState, useRef, useEffect, useCallback } from 'react'

const KEY_BINDINGS = {
  a: 'kick',
  s: 'snare',
  d: 'tom1',
  f: 'tom2',
  g: 'hihat',
  h: 'openhat',
}

const SOUND_TO_KEY = Object.entries(KEY_BINDINGS).reduce((acc, [key, sound]) => {
  acc[sound] = key.toUpperCase()
  return acc
}, {})

function DrumPad({ onPress, label, isKeyPressed, soundKey }) {
  const [pressed, setPressed] = useState(false)
  const active = pressed || isKeyPressed

  const handlePointerDown = () => {
    setPressed(true)
    onPress?.()
  }
  const handlePointerUp = () => setPressed(false)
  const handlePointerLeave = () => setPressed(false)

  const displayKey = SOUND_TO_KEY[soundKey] ?? ''

  return (
    <button
      type="button"
      className={`bg-[#9aabbd] rounded-[5px] shrink-0 size-[164px] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
        active ? 'scale-[0.97]' : 'scale-100'
      }`}
      style={{
        boxShadow: active
          ? '4px -2px 4px 0px rgba(0,0,0,0.25)'
          : '8px -4px 4px 0px rgba(0,0,0,0.25)',
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      aria-label={`${label} drum pad${displayKey ? `, key ${displayKey}` : ''}`}
    >
      <span className="sr-only">{label}</span>
      <span className="flex flex-col items-center justify-center text-sm font-semibold text-[#2d2451] select-none">
        <span>{label}</span>
        {displayKey && (
          <span className="mt-1 inline-flex items-center justify-center rounded px-2 py-0.5 text-[11px] font-mono uppercase bg-white/70 text-[#2d2451]">
            {displayKey}
          </span>
        )}
      </span>
    </button>
  )
}

function InstrumentRow({ title, pads, onPlay, activeKey }) {
  return (
    <div className="flex flex-col gap-3 w-full items-center">
      <p className="font-semibold text-xs text-white w-full leading-normal text-center">
        {title}
      </p>
      <div className="flex items-center justify-center gap-[16px] flex-wrap">
        {pads.map((pad) => (
          <DrumPad
            key={pad.soundKey}
            label={pad.label}
            soundKey={pad.soundKey}
            onPress={() => onPlay?.(pad.soundKey)}
            isKeyPressed={activeKey === pad.soundKey}
          />
        ))}
      </div>
    </div>
  )
}

// Web Audio drum synthesis (no external files, works everywhere)
function useDrumSounds() {
  const ctxRef = useRef(null)
  const noiseBuffersRef = useRef({
    snare: null,
    hihat: null,
    openhat: null,
  })

  const getContext = useCallback(() => {
    if (ctxRef.current) return ctxRef.current
    ctxRef.current = new (window.AudioContext || window.webkitAudioContext)()
    return ctxRef.current
  }, [])

  const getOrCreateNoiseBuffer = useCallback(
    (type, durationSeconds, amplitude) => {
      const ctx = getContext()
      const key = type
      if (noiseBuffersRef.current[key]) return noiseBuffersRef.current[key]
      const buffer = ctx.createBuffer(1, ctx.sampleRate * durationSeconds, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * amplitude
      }
      noiseBuffersRef.current[key] = buffer
      return buffer
    },
    [getContext],
  )

  const play = useCallback(
    (soundKey) => {
      const ctx = getContext()
      const now = ctx.currentTime

      switch (soundKey) {
        case 'kick': {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.setValueAtTime(150, now)
          osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.4)
          osc.type = 'sine'
          gain.gain.setValueAtTime(1, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4)
          osc.start(now)
          osc.stop(now + 0.4)
          break
        }
        case 'snare': {
          const noiseBuffer = getOrCreateNoiseBuffer('snare', 0.3, 0.5)
          const noise = ctx.createBufferSource()
          noise.buffer = noiseBuffer
          const noiseGain = ctx.createGain()
          noiseGain.gain.setValueAtTime(0.4, now)
          noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)
          noise.connect(noiseGain)
          noiseGain.connect(ctx.destination)
          noise.start(now)
          noise.stop(now + 0.2)
          const osc = ctx.createOscillator()
          const oscGain = ctx.createGain()
          osc.connect(oscGain)
          oscGain.connect(ctx.destination)
          osc.frequency.setValueAtTime(180, now)
          osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.1)
          oscGain.gain.setValueAtTime(0.3, now)
          oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.1)
          osc.start(now)
          osc.stop(now + 0.1)
          break
        }
        case 'tom1': {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.setValueAtTime(120, now)
          osc.frequency.exponentialRampToValueAtTime(40, now + 0.25)
          osc.type = 'sine'
          gain.gain.setValueAtTime(0.6, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25)
          osc.start(now)
          osc.stop(now + 0.25)
          break
        }
        case 'tom2': {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.setValueAtTime(90, now)
          osc.frequency.exponentialRampToValueAtTime(30, now + 0.3)
          osc.type = 'sine'
          gain.gain.setValueAtTime(0.5, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3)
          osc.start(now)
          osc.stop(now + 0.3)
          break
        }
        case 'hihat': {
          const buffer = getOrCreateNoiseBuffer('hihat', 0.08, 0.3)
          const src = ctx.createBufferSource()
          src.buffer = buffer
          const gain = ctx.createGain()
          gain.gain.setValueAtTime(0.4, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05)
          src.connect(gain)
          gain.connect(ctx.destination)
          src.start(now)
          src.stop(now + 0.08)
          break
        }
        case 'openhat': {
          const buffer = getOrCreateNoiseBuffer('openhat', 0.25, 0.25)
          const src = ctx.createBufferSource()
          src.buffer = buffer
          const gain = ctx.createGain()
          gain.gain.setValueAtTime(0.35, now)
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)
          src.connect(gain)
          gain.connect(ctx.destination)
          src.start(now)
          src.stop(now + 0.25)
          break
        }
        default:
          break
      }
    },
    [getContext, getOrCreateNoiseBuffer],
  )

  const unlock = useCallback(() => {
    const ctx = getContext()
    if (ctx.state === 'suspended') ctx.resume()
  }, [getContext])

  return { play, unlock }
}

export default function Drumkit() {
  const canvasRef = useRef(null)
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 })
  const [activeKey, setActiveKey] = useState(null)
  const { play: playSound, unlock } = useDrumSounds()

  // Unlock AudioContext on first user interaction (browser requirement)
  useEffect(() => {
    const run = () => unlock()
    const events = ['click', 'keydown', 'touchstart']
    events.forEach((e) => document.addEventListener(e, run, { once: true }))
    return () => events.forEach((e) => document.removeEventListener(e, run))
  }, [unlock])

  // Key bindings: A, S, D, F, G, H → Kick, Snare, Tom 1, Tom 2, Hi-hat, Open hat
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toLowerCase()
      const soundKey = KEY_BINDINGS[key]
      if (!soundKey || e.repeat) return
      e.preventDefault()
      setActiveKey(soundKey)
      playSound(soundKey)
    }
    const handleKeyUp = (e) => {
      const key = e.key.toLowerCase()
      if (KEY_BINDINGS[key]) {
        e.preventDefault()
        setActiveKey((prev) => (prev === KEY_BINDINGS[key] ? null : prev))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [playSound])

  useEffect(() => {
    const el = canvasRef.current?.parentElement
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setCanvasSize((prev) =>
        prev.w === width && prev.h === height ? prev : { w: width, h: height },
      )
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !canvasSize.w || !canvasSize.h) return
    const ctx = canvas.getContext('2d')
    canvas.width = canvasSize.w
    canvas.height = canvasSize.h
    let frameId = 0
    let anim = 0
    const { w, h } = canvasSize
    const midY = h / 2

    const loop = () => {
      frameId = requestAnimationFrame(loop)
      anim += 0.02
      ctx.fillStyle = '#028b5a'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(45, 36, 81, 0.4)'
      ctx.lineWidth = 2
      ctx.beginPath()
      for (let x = 0; x <= w; x += 4) {
        const t = (x / w) * Math.PI * 2 + anim
        const y = midY + Math.sin(t) * 12 + Math.sin(t * 2.3) * 8
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    loop()
    return () => {
      if (frameId) cancelAnimationFrame(frameId)
    }
  }, [canvasSize])

  return (
    <div className="bg-[#dae1d1] flex flex-col gap-3 items-center justify-center px-4 py-6 min-h-full w-full box-border max-w-[480px] mx-auto">
      <header className="w-full text-center mb-1">
        <h1 className="text-lg font-semibold text-[#2d2451]">Pocket Drumkit</h1>
        <p className="mt-1 text-xs text-[#2d2451]/80">
          Tap pads or use keys <span className="font-mono">A S D F G H</span>.
        </p>
      </header>
      {/* Waveform Visualizer */}
      <div className="bg-[#028b5a] h-[195px] relative rounded-lg shrink-0 w-full overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none rounded-[inherit]"
          style={{ boxShadow: 'inset 0px 0px 6px 9px #2d2451' }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          style={{ display: 'block' }}
        />
      </div>

      {/* Instrument Pads */}
      <div className="bg-[#7d6e78] flex flex-col gap-4 items-center p-6 rounded-lg shrink-0 w-full">
        <InstrumentRow
          title="Kick + Snare"
          pads={[
            { label: 'Kick', soundKey: 'kick' },
            { label: 'Snare', soundKey: 'snare' },
          ]}
          onPlay={playSound}
          activeKey={activeKey}
        />
        <InstrumentRow
          title="Toms"
          pads={[
            { label: 'Tom 1', soundKey: 'tom1' },
            { label: 'Tom 2', soundKey: 'tom2' },
          ]}
          onPlay={playSound}
          activeKey={activeKey}
        />
        <InstrumentRow
          title="Hats"
          pads={[
            { label: 'Hi-hat', soundKey: 'hihat' },
            { label: 'Open hat', soundKey: 'openhat' },
          ]}
          onPlay={playSound}
          activeKey={activeKey}
        />
      </div>
    </div>
  )
}
