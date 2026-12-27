# S&F Intelligence bridge

This directory contains a small, additive integration layer for the S&F Intelligence host.

## Public API

The main SFTools entrypoint loads `bridge.ts`, which exposes:

- `window.SFIntelligenceBridge.version`
- `window.SFIntelligenceBridge.createPlayerModel(rawPlayer)`
- `window.SFIntelligenceBridge.summarizePlayer(playerModel)`

The host should pass the preserved `character.sftoolsRaw` object to
`createPlayerModel`. The bridge validates the required `RawPlayer` envelope and
delegates all game-save decoding to the native `PlayerModel`. It does not invent
missing save values or attempt to reverse-engineer partial host statistics.

The summary contains decoded character statistics, equipment-slot and backpack
counts, and dungeon progress. It does not return the raw save or authentication
fields.

## Safety and compatibility

- No Endpoint login, password, cookie, session, or token is accepted or stored.
- No SFTools local storage key is read or changed by this bridge.
- Invalid input is rejected with a field-specific error.
- The API is additive; existing SFTools pages continue to use their normal models.
- The upstream project remains the source of truth for `PlayerModel`.

## Host integration status

The bridge is loaded by the SFTools index entrypoint. The S&F Intelligence host
still needs to connect its profile selector to this API and verify real exported
profiles end-to-end before replacing any existing views.
