import { createSignal } from "solid-js"
import { loadSettings, normalizeSettings, saveSettings, type AddSettings } from "../settings/settings-state"

const [preferences, update] = createSignal(loadSettings())
export { preferences }
export function changePreference(patch: Partial<AddSettings>) {
  const value = normalizeSettings({ ...preferences(), ...patch })
  update(value)
  saveSettings(value)
}
const paceKey = "aedventure.chapter.pace"
const [pace, setPace] = createSignal([2, 4].find((n) => String(n) === localStorage.getItem(paceKey)) ?? 1)
export { pace }
export function changePace() {
  setPace(pace() === 4 ? 1 : pace() * 2)
  localStorage.setItem(paceKey, String(pace()))
}
