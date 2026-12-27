/**
 * S&F Intelligence bridge for the native SFTools PlayerModel.
 *
 * Keeps the upstream PlayerModel as the single source of truth for decoding
 * character data. This adapter validates the raw export before construction
 * and exposes a small, stable summary for the host application.
 */
import { PlayerModel } from '~/core/models/player'
import type { RawPlayer } from '~/data/types'

export type SfiPlayerSummary = {
  name: string
  prefix: string
  level: number
  honor: number
  rank: number
  classId: number
  armor: number
  attributes: {
    strength: number
    dexterity: number
    intelligence: number
    constitution: number
    luck: number
  }
  equipmentSlots: number
  backpackItems: number
  dungeonProgress: {
    light: number
    shadow: number
    class: number
    tower: number
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Construct the original SFTools model without inventing missing save fields.
 * Invalid or incomplete host records are rejected with a field-specific error.
 */
export function createSfiPlayerModel(input: unknown): PlayerModel {
  if (!isRecord(input)) {
    throw new TypeError('Profil SFTools musi być obiektem JSON.')
  }

  const requiredStrings = ['identifier', 'prefix', 'name'] as const
  for (const field of requiredStrings) {
    if (typeof input[field] !== 'string' || input[field].length === 0) {
      throw new TypeError(`Nieprawidłowe pole RawPlayer: ${field}.`)
    }
  }

  for (const field of ['timestamp', 'offset'] as const) {
    if (!isFiniteNumber(input[field])) {
      throw new TypeError(`Nieprawidłowe pole RawPlayer: ${field}.`)
    }
  }

  if (!(typeof input.own === 'boolean' || isFiniteNumber(input.own))) {
    throw new TypeError('Nieprawidłowe pole RawPlayer: own.')
  }

  if (!Array.isArray(input.save) || !input.save.every(isFiniteNumber)) {
    throw new TypeError('Nieprawidłowe pole RawPlayer: save musi być tablicą liczb.')
  }

  try {
    return new PlayerModel(input as unknown as RawPlayer)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`SFTools nie mógł odczytać zapisu postaci: ${message}`)
  }
}

/** Return only decoded game statistics; never expose credentials or raw saves. */
export function summarizeSfiPlayer(player: PlayerModel): SfiPlayerSummary {
  const count = (value: unknown) => Array.isArray(value) ? value.length : 0

  return {
    name: player.Name,
    prefix: player.Prefix,
    level: player.Level,
    honor: player.Honor,
    rank: player.Rank,
    classId: Number(player.Class),
    armor: player.Armor,
    attributes: {
      strength: player.Strength.Total,
      dexterity: player.Dexterity.Total,
      intelligence: player.Intelligence.Total,
      constitution: player.Constitution.Total,
      luck: player.Luck.Total
    },
    equipmentSlots: Object.values(player.Items).filter(Boolean).length,
    backpackItems: count(player.Inventory?.Backpack),
    dungeonProgress: {
      light: count(player.Dungeons?.Normal),
      shadow: count(player.Dungeons?.Shadow),
      class: count(player.Dungeons?.Class),
      tower: Number(player.Dungeons?.Tower ?? 0)
    }
  }
}
