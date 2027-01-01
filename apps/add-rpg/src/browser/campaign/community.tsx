import { Index, Show } from "solid-js"
import type { SimulationSnapshot } from "@aedventure/add-runtime-client"
import * as UI from "./design/elements"

type Report = NonNullable<SimulationSnapshot["communities"]>[number]
export function Community(p: { report: Report; fr: boolean }) {
  const t = (en: string, fr: string) => p.fr ? fr : en
  const site = () => p.report
  const s = () => site().status
  const dive = () => site().vaults.find((v) => v[1][0])
  const name = (i: number) => site().people[i - 1]?.[0][p.fr ? 1 : 0]?.split(" · ")[0]
  const job = (task: number) => [
    t("At home","Au foyer"),t("Harvesting","Récolte"),t("Tending","Entretien"),
    t("Teaching","Transmission"),t("In council","Au conseil")
  ][task]
  return <UI.Group data-community={site().id}>
    <Show when={!site().met}><UI.Story>{t(...site().intro)}</UI.Story></Show>
    <Show when={dive()}>{v => <>
      <UI.Strong>{t(...v()[0])} · {t("Rooms cleared","Salles franchies")} {v()[1][1]}</UI.Strong>
      <UI.Note>{t("Stamina","Vigueur")} {v()[1][2]}
        <Show when={v()[1][3]>0}> · {t("Opponent","Adversaire")} {v()[1][3]}</Show>
      </UI.Note>
    </>}</Show>
    <Show when={site().people.length && !dive()}>
      <Show when={s()[9] || s()[4]}>
        <UI.Note>{s()[4]===2 ? t("Strike. Trade has stopped.","Grève. Le commerce est suspendu.") :
          s()[4]===1 ? t("A petition freezes bulk trade.","Une pétition bloque les ventes en gros.") :
          t("The council throws a party for ","Le conseil organise une fête pour ")+name(s()[10])+"."}</UI.Note>
      </Show>
      <UI.Disclosure data-culture="">
        <UI.Summary>{t("Life here","Vie locale")} · {site().people.length} {t("residents","habitants")} · {s()[0]} {t("stores","réserves")}</UI.Summary>
        <UI.Story>{t(...site().culture)}</UI.Story>
        <UI.Note>{t("Cohesion","Cohésion")} {s()[1]} · {t("Dissent","Dissidence")} {s()[3]} · {t("Standing","Réputation")} {s()[11]}</UI.Note>
        <UI.Hint>{t("Work periods","Périodes de travail")} {s()[5]} · {t("Research","Recherche")} {s()[6]}/{s()[7]} · {t("Discoveries","Découvertes")} {s()[8]}</UI.Hint>
        <Show when={site().school[1]}>
          <UI.Paragraph data-school="local">
            {site().school[0]>0 ? t("A new approach","Une autre approche") : t("A finer technique","Un geste plus fin")}
            {" · "}{t("edition","version")} {site().school[1]+1}
            <UI.Break />{name(site().school[2])} · {t("shift","quart")} {site().school[3]}
          </UI.Paragraph>
        </Show>
        <Index each={site().habitats}>{(h)=><UI.Paragraph>{t(...h()[0])} · {h()[1]}/{h()[2]}</UI.Paragraph>}</Index>
        <Index each={site().people}>{(person,index)=>{
          const a=()=>person()[1]
          return <UI.Disclosure data-inhabitant="">
            <UI.Summary>{name(index+1)} · {job(a()[1])}</UI.Summary>
            <UI.Strong>{t(...person()[0])} · {a()[0]} {t("years","ans")}</UI.Strong>
            <Show when={a()[10] !== 1}>
              <UI.Hint data-life-stage={a()[10]}>
                {a()[10] === 0
                  ? t("Learning and tending habitats", "Apprentissage et entretien des habitats")
                  : t("Retired from harvesting", "À la retraite pour les récoltes")}
              </UI.Hint>
            </Show>
            <UI.Paragraph>{t("Skill","Maîtrise")} {a()[3]} · {t("Loyalty","Loyauté")} {a()[4]} · {t("Ambition","Ambition")} {a()[5]}</UI.Paragraph>
            <UI.Hint>{t(...site().habitats[a()[8]][0])}
              <Show when={a()[6]}> · {a()[7]?t("Taught by ","Formé par ")+name(a()[7]):t("Knows the method","Connaît la méthode")}</Show>
              <Show when={a()[9]}> · {t("edition","version")} {a()[9]+1}</Show>
              <Show when={a()[2]}> · {t("Requested work","Mission confiée")} · {job(a()[2])}</Show>
            </UI.Hint>
          </UI.Disclosure>
        }}</Index>
      </UI.Disclosure>
    </Show>
  </UI.Group>
}
