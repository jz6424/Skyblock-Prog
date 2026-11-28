import "server-only";
import { DEMO_GARDEN, DEMO_GEAR, DEMO_NAME, DEMO_PROFILES, DEMO_UUID } from "./demo/profile";
import { fetchGarden, fetchMuseum, fetchProfiles, resolvePlayer } from "./hypixel/client";
import { buildSnapshot, pickProfile } from "./skyblock/snapshot";
import type { PlayerSnapshot } from "./skyblock/types";

export function isDemoName(name: string): boolean {
  return name.trim().toLowerCase() === "demo";
}

/** Load a player's snapshot. The name "demo" always returns bundled data. */
export async function loadSnapshot(name: string, profileName?: string): Promise<PlayerSnapshot> {
  if (isDemoName(name)) {
    return buildSnapshot({
      player: { uuid: DEMO_UUID, name: DEMO_NAME },
      profiles: DEMO_PROFILES,
      profile: DEMO_PROFILES[0],
      garden: DEMO_GARDEN,
      gear: DEMO_GEAR,
      demo: true,
    });
  }
  const player = await resolvePlayer(name);
  const profiles = await fetchProfiles(player.uuid);
  const profile = pickProfile(profiles, player.uuid, profileName);
  const profileId = String(profile.profile_id);
  const [garden, museum] = await Promise.all([fetchGarden(profileId), fetchMuseum(profileId, player.uuid)]);
  return buildSnapshot({ player, profiles, profile, garden, museum });
}
