import { crystalAwake } from "./resonance"
import { preferences } from "./preferences"
import { effectiveMusicVolume, effectiveSfxVolume } from "../settings/settings-state"
import { CAMPAIGN_SCENES, type SimulationSnapshot, type CampaignAction } from "@aedventure/add-runtime-client"

// Original procedural score. Each voice listens to a different part of the
// projection. A shared audio clock lets the scene change without restarting.
type Frame = { game: SimulationSnapshot; panel: string }
type Voice = { hz: number; duration: number; level: number; shape?: OscillatorType; end?: number }
function voices({ game, panel }: Frame, step: number): Voice[] {
  const c = game.campaign!
  if (panel === "crossing") {
    // The drum belongs to the people still inside the grotto.
    if (!c.crossing?.active) return []
    if (c.crossing.inside && step % 4 === 0) return [{ hz: 168, end: 62, duration: 0.6, level: 0.14 }]
    return []
  }
  if (!crystalAwake(game)) return []
  const scene = CAMPAIGN_SCENES[c.scene]
  const danger =
    scene.voice === "danger" || !!c.equipment?.bout || !!c.depths.run?.fight || (panel === "region" && c.region.policy === "march")
  const root = scene.place === "bresme" || panel === "depths" ? 97.999 : 110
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
  // The workshop, water, relays and archive share the same 16-pulse
  // transport. Resting or unpowered instruments drop out on the next beat.
  if (panel === "town") {
    c.town.sites.forEach((site, i) => {
      if (site.status !== "running" || (step + i * 5) % 8 !== 0) return
      const metal = site.kind === "forge" || site.kind === "yard"
      const ratio = [1, 1.5, 2, 2.5, 3, 4][i % 6]
      result.push({
        hz: root * ratio * (metal ? 3 : 1),
        duration: metal ? 0.16 : 0.86,
        level: 0.044,
        shape: metal ? "triangle" : "sine",
      })
      if (site.automated) result.push({ hz: 98, end: 39, duration: 0.19, level: 0.045 })
    })
  }
  if (panel === "reels" && step % 4 === 2) {
    const tape = c.chronicle.takes.at(-(1 + Math.floor(step / 4)))
    if (tape)
      result.push({ hz: root * (tape.side ? 1.5 : 2) * (1 + (tape.reel % 3)), duration: 2.6, level: 0.04 })
  }
  if (panel === "region") {
    c.region.sites.forEach((site, i) => {
      if (!site.connected || step !== i + 1) return
      result.push({
        hz: root * (1 + site.rank / 2) * (site.holder === "ally" ? 2 : 1),
        duration: 1.75,
        level: 0.032,
      })
    })
    if (c.region.pressure && step % 4 === 2) result.push({ hz: 90, end: 38, duration: 0.25, level: 0.061 })
  }
  if (panel === "depths" && step % 8 === 5) {
    const pitch = root * (c.depths.run?.fork ? 4 : 3)
    result.push({ hz: pitch, duration: 2.25, level: 0.05 }, { hz: pitch * 2.013, duration: 1.7, level: 0.02 })
  }
  if (panel === "map" || panel === "orders") {
    // The last room sounded for each part changes its timbre and beat.
    // Listen through the existing music gain and low-pass, never through
    // a separate audio player. Original synthesis, no sampled repertoire.
    const desk=c.recorder
    if(desk?.playback&&desk.rooms){
      const book = c.horizon?.frontier
      for(const part of ["bass","voice","keys"] as const){
        if (book?.guardian != null) {
          if (part === "voice" && !book.wear[0] || part === "keys" && !book.wear[1]) continue
          // The elected performer answers the venue trio with their own field take.
          if (part === "bass" && step === (book.guardian ? 10 : 7))
            result.push({ hz: root * (book.guardian ? 1.25 : 2.25), end: root, duration: book.guardian ? .18 : .82, level: .028 })
        }
        let cell: number|undefined
        for(let i=desk.rooms.length-1;i>=0;i--){
          if(desk.rooms[i].part===part){cell=desk.rooms[i].at;break}
        }
        if(cell==null)continue
        const n=cell%3
        if(part==="bass"&&step===1+4*n)result.push({hz:root*1.5,end:root*.52,duration:.36,level:.044})
        if(part==="voice"&&step===4+4*n)result.push({hz:root*3,end:root*(3.02+n*.01),duration:1.55,level:.018})
        if(part==="keys"&&(step===2+4*n||step===15))result.push({hz:root*(4+n*.5),duration:.27,level:.021,shape:"triangle"})
      }
    }
    c.field.powered.forEach((i, n) => {
      if (step === 2 + n * 4) result.push({ hz: root * (2 + (i % 4)), duration: 0.84, level: 0.042 })
    })
    if (c.field.walk && step % 4 === 2) result.push({ hz: 200, end: 56, duration: 0.12, level: 0.05 })
  }
  return result
}

export function score(frame: () => Frame, pulse: (step: number) => void) {
  let context: AudioContext | undefined
  let clock = 0
  let beat = 0
  let timer: number | undefined
  let visual: number | undefined
  function sound(v: Voice, at: number, bed = false) {
    const volume = (bed ? effectiveMusicVolume : effectiveSfxVolume)(preferences())
    if (!volume) return
    const ctx = context!
    const tone = ctx.createOscillator()
    const gain = ctx.createGain()
    tone.type = v.shape ?? "sine"
    tone.frequency.setValueAtTime(v.hz, at)
    if (v.end) tone.frequency.exponentialRampToValueAtTime(v.end, at + v.duration * 0.6)
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(v.level * volume, at + Math.min(v.duration * 0.12, 0.18))
    gain.gain.exponentialRampToValueAtTime(0.0001, at + v.duration)
    tone.connect(gain)
    if (frame().game?.campaign?.scars?.muffled) {
      // Keep the low pulse and visual beat legible without touching the
      // player's volume settings. No effect remains after treatment.
      const filter = ctx.createBiquadFilter()
      filter.type = "lowpass"
      filter.frequency.value = 270
      filter.Q.value = 0.6
      gain.connect(filter).connect(ctx.destination)
      tone.onended = () => filter.disconnect()
    } else gain.connect(ctx.destination)
    tone.start(at)
    tone.stop(at + v.duration)
  }
  function schedule() {
    if (!context || document.hidden) return
    if (clock < context.currentTime) clock = context.currentTime + 0.01
    while (clock < context.currentTime + 0.14) {
      const input = frame()
      for (const voice of voices(input, beat)) sound(voice, clock, true)
      const currentBeat = beat
      visual = window.setTimeout(() => pulse(currentBeat), Math.max(0, clock - context.currentTime) * 1000)
      clock += input.game.activeCombat || input.game.campaign?.depths.run?.fight ? 0.21 : 0.375
      beat = (beat + 1) % 16
    }
  }
  function stop() {
    clearInterval(timer)
    clearTimeout(visual)
    pulse(-1)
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
    accent(action: CampaignAction) {
      if (!context) return
      const time = context.currentTime
      if (typeof action === "object" && "crossing" in action && typeof action.crossing === "object") {
        sound({ hz: 156, end: 63, duration: 0.13, level: 0.085 }, time)
        sound({ hz: 112, end: 44, duration: 0.16, level: 0.072 }, time + 0.26)
        return
      }
      if (typeof action==="object" && "recorder" in action) {
        sound({hz:700,end:125,duration:.042,level:.044,shape:"triangle"},time)
        sound({hz:340,end:105,duration:.086,level:.035},time+.075)
        return
      }
      if (typeof action==="object" && "horizon" in action&&"soundcheck" in action.horizon){
        const {part,at}=action.horizon.soundcheck
        const hz=(part==="bass"?106:part==="voice"?212:424)*(1+(at%3)/8)
        sound({hz,end:part==="bass"?hz/2:hz*1.007,duration:.8,level:.065},time)
        sound({hz:hz*1.5,duration:.67,level:.025},time+.15)
        return
      }
      if (action === "play") {
        sound({ hz: 168, end: 49, duration: 0.41, level: 0.2 }, time)
        sound({ hz: 370, end: 130, duration: 0.045, level: 0.05, shape: "triangle" }, time)
        return
      }
      const phrase =
        typeof action === "object"
          ? "record" in action
            ? action.record.side
              ? [330, 220, 165]
              : [165, 247.5, 330]
            : "depths" in action
              ? action.depths === "strike"
                ? [82, 61]
                : [196, 392]
              : "town" in action
                ? [330, 495]
                : "region" in action
                  ? [147, 294, 441]
                  : [220, 440]
          : action === "share"
            ? [220, 330, 440, 660]
            : [293.66]
      phrase.forEach((hz, i) => sound({ hz, duration: 0.7, level: 0.084 }, time + i * 0.12))
    },
  }
}
