import { CHAPTER_SCENES, type SimulationSnapshot, type ChapterAction } from "@aedventure/add-runtime-client"

// Original procedural score. Each voice listens to a different part of the
// projection. A shared audio clock lets the scene change without restarting.
type Frame = { game: SimulationSnapshot; panel: string }
type Voice = { hz: number; duration: number; level: number; shape?: OscillatorType; end?: number }
function voices({ game, panel }: Frame, step: number): Voice[] {
  const c = game.chapter!
  const scene = CHAPTER_SCENES[c.scene]
  const danger = scene.voice === "danger"
  const root = scene.place === "bresme" ? 97.999 : 110
  const result: Voice[] = []
  if (step % (danger ? 2 : 4) === 0)
    result.push({ hz: root * 1.7, end: root / 2, duration: 0.39, level: 0.16 })
  if (game.power.chorusGenerationPerSecond > 0 && step % 8 === 1)
    result.push({
      hz: root * (c.lastChoice === "keep" ? 1.2 : 1.5),
      duration: 2.8,
      level: 0.043,
      shape: "triangle",
    })
  if (step % 4 === 3 && (game.bubble.stabilizedRing || scene.voice === "call"))
    result.push({ hz: root * (step === 7 ? 3 : 2), duration: 1.3, level: 0.047 })
  if (c.overtone && step % 3 === 0)
    result.push({ hz: root * (step % 2 ? 5 : 6), duration: 1.1, level: 0.025 })
  if ((panel === "map" || scene.voice === "answer") && step === 6)
    result.push({ hz: root * 4, end: root * 4.01, duration: 2.4, level: 0.036 })
  if ((c.decision === "charter" || c.scene === "council") && step === 12)
    result.push({ hz: root * 2.5, duration: 1.4, level: 0.045 })
  if (c.decision === "seize" && (step === 5 || step === 11))
    result.push({ hz: root * 1.9, end: root, duration: 0.32, level: 0.05, shape: "triangle" })
  if (c.automation && step % 2 === 1)
    result.push({ hz: 720, end: 210, duration: 0.056, level: 0.035, shape: "triangle" })
  return result
}

export function score(frame: () => Frame) {
  let context: AudioContext | undefined
  let clock = 0
  let beat = 0
  let timer: number | undefined
  function sound(v: Voice, at: number) {
    const ctx = context!
    const tone = ctx.createOscillator()
    const gain = ctx.createGain()
    tone.type = v.shape ?? "sine"
    tone.frequency.setValueAtTime(v.hz, at)
    if (v.end) tone.frequency.exponentialRampToValueAtTime(v.end, at + v.duration * 0.6)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(v.level, at + Math.min(v.duration * 0.12, 0.18))
    gain.gain.exponentialRampToValueAtTime(0.0001, at + v.duration)
    tone.connect(gain).connect(ctx.destination)
    tone.start(at)
    tone.stop(at + v.duration)
  }
  function schedule() {
    if (!context || document.hidden) return
    if (clock < context.currentTime) clock = context.currentTime + 0.01
    while (clock < context.currentTime + 0.14) {
      const input = frame()
      for (const voice of voices(input, beat)) sound(voice, clock)
      clock += input.game.activeCombat ? 0.21 : 0.375
      beat = (beat + 1) % 16
    }
  }
  function stop() {
    clearInterval(timer)
    void context?.close()
    context = undefined
  }
  return {
    stop,
    start() {
      if (context) return
      context = new AudioContext()
      void context.resume()
      clock = 0
      schedule()
      timer = window.setInterval(schedule, 55)
    },
    accent(action: ChapterAction) {
      if (!context) return
      const time = context.currentTime
      const phrase =
        action === "play" ? [146.83, 220, 329.63] : action === "share" ? [220, 330, 440, 660] : [293.66]
      phrase.forEach((hz, i) => sound({ hz, duration: 0.7, level: 0.084 }, time + i * 0.12))
    },
  }
}
