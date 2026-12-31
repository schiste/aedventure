//! Expeditions run on the campaign's event clock. A callback changes the
//! trip to a locked return leg. Only a completed trip gets the classic XP.
use super::*;
use crate::simulation::campaign::engine::{Entity, Outcome, rules};
use crate::simulation::campaign::town::crew::Trade;
use crate::{
    game_data::{
        RESONANCE_MATERIAL_ECHO_SHARDS, RESONANCE_MATERIAL_HARMONIC_RESIDUE,
        RESONANCE_MATERIAL_SIGNAL_SCRAP, RESOURCE_STONE, RESOURCE_VIBES, RESOURCE_WATER,
    },
    simulation::{Simulation, expedition_risk_state},
    state::{ExpeditionJob, cube_distance},
};

fn discover(s: &mut GameState, origin: Option<usize>, clues: u16) -> Vec<usize> {
    let Some(h) = origin.and_then(|i| s.hexes.get(i)) else {
        return Vec::new();
    };
    let center = (h.q, h.r);
    let mut found = Vec::new();
    if clues == 0 {
        return found;
    }
    // Scouts can report a neighbour. They never claim an arrival, enter a
    // dungeon, write the Hero's diary or resolve a local investigation.
    for (i, h) in s.hexes.iter().enumerate() {
        if h.state != HexVisualState::Blocked
            && cube_distance(h.q, h.r, center.0, center.1) == 1
            && s.discovered_cells.insert(HexCoordState::new(h.q, h.r))
        {
            found.push(i);
            if found.len() >= usize::from(clues) {
                break;
            }
        }
    }
    found
}

fn recall_loot(sim: &mut Simulation, job: &Job, target: &ExpeditionTargetDef) -> ExpeditionReport {
    let share = 0.66 * job.fraction.clamp(0., 1.);
    let reward = target.expected_loot;
    let items = |amount: u16| (share * f64::from(amount)).floor() as u16;
    let echo_shards_gained = items(reward.echo_shards);
    let signal_scrap_gained = items(reward.signal_scrap);
    let harmonic_residue_gained = items(reward.harmonic_residue);
    sim.add_resonance_material(RESONANCE_MATERIAL_ECHO_SHARDS, echo_shards_gained);
    sim.add_resonance_material(RESONANCE_MATERIAL_SIGNAL_SCRAP, signal_scrap_gained);
    sim.add_resonance_material(RESONANCE_MATERIAL_HARMONIC_RESIDUE, harmonic_residue_gained);
    ExpeditionReport {
        id: job.id,
        target_id: target.id.into(),
        assigned_crew: job.team.size(),
        duration_seconds: job.duration,
        risk: expedition_risk_state(target.risk),
        stone_gained: sim.add_capped_resource(RESOURCE_STONE, share * reward.stone),
        water_gained: sim.add_capped_resource(RESOURCE_WATER, share * reward.water),
        vibes_gained: sim.add_capped_resource(RESOURCE_VIBES, share * reward.vibes),
        echo_shards_gained,
        signal_scrap_gained,
        harmonic_residue_gained,
        wounds: 0,
        clues: items(reward.clues),
        dungeon_leads: items(reward.dungeon_leads),
    }
}

fn settle(sim: &mut Simulation, c: &mut Campaign, index: usize, mut job: Job) {
    let t = &mut c.town;
    let residents = t.population() as u32;
    let route = &mut t.dispatch.routes[index];
    let target = route.target;
    let full = job.reason == Reason::Home;
    if !job.resting {
        let mut def = *target.def();
        if job.extra {
            def.expected_loot.stone *= 1.25;
            def.expected_loot.echo_shards += 1;
        }
        let report = if full {
            if let Some(brief) = job.brief {
                brief.reward(&mut def);
            }
            t.band.credit(sim, job.id);
            route.completed = route.completed.saturating_add(1);
            let expedition = ExpeditionJob {
                id: job.id,
                target_id: def.id.to_string(),
                assigned_crew: job.team.size(),
                duration_seconds: job.duration,
                remaining_seconds: 0.,
                risk: expedition_risk_state(def.risk),
            };
            sim.complete_expedition_job(&expedition, &def)
        } else {
            recall_loot(sim, &job, &def)
        };
        let revealed = discover(&mut sim.state, route.cell, report.clues);
        let wounds = report.wounds;
        // The same eight-entry log, counters and progression as the old desk.
        sim.record_expedition_return(report.clone(), &def, full);
        // The guide deciphers a previous field sketch. Never solve a named
        // site, complete active fieldwork or grant an unvisited cell.
        let investigation = if full
            && !c.horizon.outside()
            && c.horizon.task.is_none()
            && matches!(
                job.brief.and_then(|b| b.craft),
                Some(Trade::Teacher | Trade::Cartographer)
            ) {
            c.horizon
                .records
                .iter_mut()
                .find(|r| {
                    r.visits > 0
                        && !r.surveyed
                        && !crate::simulation::campaign::horizon::reserved_for_story(r.cell)
                })
                .map(|r| {
                    r.surveyed = true;
                    r.cell
                })
        } else {
            None
        };
        let mut participants = t.band.party(job.id, &t.chair_lines);
        participants.push(Entity::Expedition(c.cycle, job.id));
        let id = c.world.record(
            Outcome::Return(u32::from(wounds)),
            participants,
            vec![Entity::Studio],
            None,
        );
        if let Some(cell) = investigation {
            c.world.report(cell, id);
            c.horizon.notes = c.horizon.notes.saturating_add(1);
            c.horizon.packs = c.horizon.packs.saturating_add(1);
        }
        route.last = Some(Last {
            team: job.team,
            missed_bass_rate: t.band.absent_bass(job.id)
                * sim.bassline_output_per_worker()
                * sim.crew_efficiency_multiplier(),
            investigation,
            reason: job.reason,
            report,
            revealed,
            brief: job.brief,
            stopped: false,
        });
        if wounds > 0 {
            job.resting = true;
            job.fraction = 1.;
            job.remaining = f64::from(wounds)
                * job
                    .brief
                    .map_or(rules().wound_seconds, guides::Brief::recovery);
            route.job = Some(job);
            return;
        }
    }
    if full && job.repeats > 0 {
        let mut plan = route.offers[usize::from(job.extra)];
        if let Some(brief) = job.brief {
            brief.apply(route, &mut plan);
        }
        let time = route.permanent || !target.forward() || route.lifetime + EPS >= plan.duration;
        let next_strain = job.brief.map_or(rules().strain, |b| b.strain);
        let can_repeat = !t.band.members.iter().any(|p| {
            p.on_job(job.id)
                && p.exposure.saturating_add(next_strain.saturating_mul(2)) >= rules().exposure_cap
        });
        if can_repeat
            && t.dispatch.automation
            && route.online
            && time
            && (plan.supplies == 0 || t.supplies >= plan.supplies + residents)
        {
            let strain = job.brief.map_or(rules().strain, |b| b.strain);
            let recovery = f64::from(rules().recovery(
                strain,
                job.brief.is_some_and(|b| b.craft == Some(Trade::Healer)),
            ));
            t.band.field_return(job.id, strain, recovery);
            plan.team = job.team;
            t.supplies -= plan.supplies;
            let mut next = new_job(&mut sim.state, plan, job.extra, job.repeats - 1);
            next.brief = job.brief;
            next.depart(&mut t.band);
            route.job = Some(next);
            return;
        }
        if let Some(last) = &mut route.last {
            last.stopped = true;
        }
    }
    let strain = job.brief.map_or(rules().strain, |b| {
        if full {
            b.strain
        } else {
            (f64::from(b.strain) * job.fraction).ceil() as u8
        }
    });
    let recovery = f64::from(rules().recovery(
        strain,
        job.brief.is_some_and(|b| b.craft == Some(Trade::Healer)),
    ));
    t.band.field_return(job.id, strain, recovery);
    job.team.staff(&mut sim.state, true);
}

impl Simulation {
    /// Called after the yard settles its shift. until_shift also splits on
    /// return, infirmary release and camp expiry. Never credit those workers
    /// to the Crystal for the interval they spent in the field.
    pub(in crate::simulation::campaign) fn tick_dispatch(
        &mut self,
        c: &mut Campaign,
        step: f64,
        offline: bool,
    ) -> bool {
        if c.decision.is_none() || !tasks::Permission::Delegated.allowed(offline, c.orders) {
            return false;
        }
        // A trip settling at this boundary cannot also have rested during it.
        c.town.band.recover_before_returns(step);
        let before = (c.town.departed_crew(), c.town.outpost_upkeep());
        let mut due = [None, None, None];
        for (i, route) in c.town.dispatch.routes.iter_mut().enumerate() {
            if route.deployed && !route.permanent {
                route.lifetime = (route.lifetime - step).max(0.);
                if route.lifetime <= EPS {
                    route.deployed = false;
                    route.paused = false;
                }
            }
            due[i] = tasks::advance(&mut route.job, step);
        }
        // Losing cover during work snapshots precisely the paid interval.
        // Expiry exactly at the finish line honours a complete trip.
        sync(&self.state, c);
        for (i, job) in due.into_iter().enumerate() {
            if let Some(job) = job {
                settle(self, c, i, job)
            }
        }
        before != (c.town.departed_crew(), c.town.outpost_upkeep())
    }
}
