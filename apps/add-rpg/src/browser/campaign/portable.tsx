import * as UI from "./design/elements"
import * as geometry from "./design/geometry"
import { createSignal, Show } from "solid-js"
import { SimulationClient, type CampaignSnapshot } from "@aedventure/add-runtime-client"
import { FALLBACK, SLOT, hasCampaignPayload, readGameKey } from "./storage"
import { Icon } from "./glyph"

type Transfer = { payload: string; at: number }
export type Preview = { data: string; hero: CampaignSnapshot; date: Date }

// Deserialize in a separate worker, using the game's own migration code.
// Nothing from a candidate save is written to the live slot during inspection.
export function inspect(raw: string | { newGame: true; quick: boolean }): Promise<Preview> {
  return new Promise((resolve, reject) => {
    if (typeof raw === "string" && raw.length > 3 * 1024 * 1024) throw new Error("oversize")
    const data: Transfer | undefined = typeof raw === "string" ? JSON.parse(raw) : undefined
    if (
      typeof raw === "string" &&
      (!data ||
        !Number.isSafeInteger(data.at) ||
        data.at < 0 ||
        data.at > Date.now() + 86400000 ||
        typeof data.payload !== "string" ||
        !hasCampaignPayload(data.payload))
    )
      throw new Error("invalid slot")
    const worker = new Worker(new URL("../../workers/add-runtime.worker.ts", import.meta.url), {
      type: "module",
    })
    let hero: CampaignSnapshot | undefined
    const stop = () => {
      clearTimeout(timer)
      sandbox.dispose()
    }
    const fail = () => {
      stop()
      reject(new Error("invalid save"))
    }
    const timer = window.setTimeout(fail, 15000)
    worker.onerror = fail
    const sandbox: SimulationClient = new SimulationClient({
      worker,
      onReady: () => {
        if (typeof raw === "string") sandbox.importSave(data!.payload)
        else sandbox.campaignAction({ crossing: raw.quick ? "start" : "prologue" })
      },
      onSnapshot(s) {
        if (hero) return
        if (!s.campaign?.cycle || (s.campaign.depths.run && s.campaign.field.walk)) {
          fail()
          return
        }
        hero = s.campaign
        sandbox.exportSave()
      },
      onSave(payload) {
        if (!hero) {
          fail()
          return
        }
        stop()
        const at = data?.at ?? Date.now()
        resolve({ data: JSON.stringify({ at, payload }), hero, date: new Date(at) })
      },
      onError: fail,
    })
    sandbox.init()
  })
}
export function PortableSave(p: {
  fr: boolean
  replace: (data: string) => void
  inMenu?: boolean
  canDownload?: boolean
}) {
  const text = (en: string, fr: string) => (p.fr ? fr : en)
  const [candidate, preview] = createSignal<Preview>()
  const [message, setMessage] = createSignal("")
  const [busy, setBusy] = createSignal(false)
  const previous = readGameKey(FALLBACK)
  const download = () => {
    const value = readGameKey(SLOT)
    if (!value) return
    const url = URL.createObjectURL(new Blob([value], { type: "application/json" }))
    geometry.saveFile(url, "Aedventure-" + new Date().toISOString().slice(0, 10) + ".json")
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  const check = async (input: File | string) => {
    preview(undefined)
    setMessage("")
    setBusy(true)
    try {
      if (typeof input !== "string" && input.size > 3 * 1024 * 1024) throw new Error("oversize")
      preview(await inspect(typeof input === "string" ? input : await input.text()))
    } catch {
      setMessage(
        text(
          "This save could not be opened. Your current game is safe.",
          "Sauvegarde illisible. La partie en cours est intacte.",
        ),
      )
    } finally {
      setBusy(false)
    }
  }
  let picker!: HTMLInputElement
  return (
    <UI.Disclosure class="portable">
      <UI.Summary>{text("Move a save", "Transférer une partie")}</UI.Summary>
      <UI.Group>
        <Show when={p.canDownload !== false}>
          <UI.Button data-transfer="download" onClick={download}>
            <Icon name="save" size={16} />
            {text("Download", "Télécharger")}
          </UI.Button>
        </Show>
        <UI.Input
          ref={picker}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={() => {
            const file = picker.files?.[0]
            if (file) void check(file)
            picker.value = ""
          }}
        />
        <UI.Button disabled={busy()} onClick={() => picker.click()}>
          {text("Open a file", "Ouvrir un fichier")}
        </UI.Button>
        <Show when={!p.inMenu && previous}>
          {(data) => (
            <UI.Button disabled={busy()} onClick={() => check(data())}>
              {text("Previous slot", "Partie précédente")}
            </UI.Button>
          )}
        </Show>
      </UI.Group>
      <Show when={busy()}>…</Show>
      <Show when={message()}>
        <UI.Hint role="status">{message()}</UI.Hint>
      </Show>
      <Show when={candidate()}>
        {(save) => (
          <>
            <UI.Paragraph>
              Cycle {save().hero.cycle} · {save().hero.memory} {text("memories", "souvenirs")} ·{" "}
              {save().date.toLocaleString(p.fr ? "fr" : "en")}
            </UI.Paragraph>
            <UI.Paragraph>
              {text(
                "Restoring keeps your current save in Previous slot.",
                "La partie actuelle sera conservée dans Partie précédente.",
              )}
            </UI.Paragraph>
            <UI.Group>
              <UI.Button
                data-transfer="replace"
                onClick={() => {
                  try {
                    p.replace(save().data)
                  } catch {
                    setMessage(text("Not enough storage.", "Espace insuffisant."))
                  }
                }}
              >
                {text("Restore save", "Charger la partie")}
              </UI.Button>
              <UI.Button onClick={() => preview(undefined)}>{text("Cancel", "Annuler")}</UI.Button>
            </UI.Group>
          </>
        )}
      </Show>
    </UI.Disclosure>
  )
}
