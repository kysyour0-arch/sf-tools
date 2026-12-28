<template>
  <section class="mt-5 overflow-hidden rounded-2xl border border-accent/40 bg-surface/95 shadow-2xl shadow-black/30">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
      <div>
        <div class="text-xs font-black tracking-[0.2em] text-accent uppercase">S&F Intelligence · AI</div>
        <h2 class="mt-1 text-xl font-black text-white">Asystent gry</h2>
        <p class="mt-1 text-xs text-muted">Porady na podstawie modułów SFTools i zsynchronizowanych danych postaci.</p>
      </div>
      <button class="rounded-lg border border-line px-3 py-2 text-sm font-bold text-muted transition hover:bg-page hover:text-white" @click="emit('close')">Zamknij</button>
    </div>
    <div class="grid gap-4 p-4 sm:p-6">
      <div class="rounded-xl border border-line bg-page/70 p-3 sm:p-4">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <p class="text-sm font-bold text-white">{{ player ? 'Postać połączona' : 'Połącz postać z asystentem' }}</p>
            <p class="mt-1 text-xs leading-relaxed text-muted">{{ player ? `${player.Name} · ${player.Prefix} · poziom ${player.Level}` : 'Zaloguj się na konto Shakes & Fidget i wybierz postać. Nie potrzebujesz rozszerzenia przeglądarki.' }}</p>
          </div>
          <button type="button" class="shrink-0 rounded-xl bg-accent px-4 py-3 text-sm font-black text-page transition hover:brightness-110" @click="connectCharacter()">{{ player ? 'Zmień postać' : 'Zaloguj i połącz' }}</button>
          <span v-if="player" class="shrink-0 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300">Połączono</span>
        </div>
        <p v-if="!player && synchronization.isActive" class="mt-2 text-xs text-accent">Synchronizacja desktopowa jest aktywna. Możesz też połączyć konto bezpośrednio powyżej.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button v-for="prompt in prompts" :key="prompt" class="rounded-full border border-line bg-page/70 px-3 py-2 text-xs font-semibold text-muted transition hover:border-accent/60 hover:text-white" @click="question = prompt">{{ prompt }}</button>
      </div>
      <div class="max-h-[420px] min-h-40 space-y-3 overflow-y-auto rounded-xl border border-line bg-page/70 p-3 sm:p-4" aria-live="polite">
        <div v-if="!messages.length" class="py-8 text-center">
          <div class="text-3xl">✦</div>
          <p class="mt-3 text-sm font-bold text-white">W czym mogę pomóc?</p>
          <p class="mx-auto mt-1 max-w-lg text-xs leading-relaxed text-muted">Zapytaj o rozwój postaci, lochy, zwierzaki, twierdzę, runy, ekwipunek lub zaplanuj kolejne kroki.</p>
        </div>
        <article v-for="(message, index) in messages" :key="index" class="max-w-[95%] rounded-xl px-3 py-3 text-sm leading-relaxed sm:max-w-[85%]" :class="message.role === 'user' ? 'ml-auto border border-accent/30 bg-accent/10 text-white' : 'border border-line bg-surface text-muted'">
          <div class="mb-1 text-[10px] font-black uppercase tracking-wider" :class="message.role === 'user' ? 'text-accent' : 'text-white'">{{ message.role === 'user' ? 'Ty' : 'Asystent' }}</div>
          <p class="whitespace-pre-wrap">{{ message.content }}</p>
        </article>
        <p v-if="loading" class="text-xs text-accent">Asystent analizuje pytanie…</p>
      </div>
      <form class="flex flex-col gap-2 sm:flex-row" @submit.prevent="send">
        <input v-model="question" :disabled="loading" maxlength="4000" class="min-w-0 flex-1 rounded-xl border border-line bg-page px-4 py-3 text-sm text-white outline-none focus:border-accent" placeholder="Napisz, co chcesz wiedzieć…" />
        <button :disabled="loading || !question.trim()" class="rounded-xl bg-accent px-5 py-3 text-sm font-black text-page transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">{{ loading ? 'Wysyłanie…' : 'Zapytaj' }}</button>
      </form>
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
        <span>{{ player ? 'Dołączono bezpieczne podsumowanie aktywnej postaci.' : 'Brak aktywnej postaci — możesz pytać o ogólne porady.' }}</span>
        <button class="underline decoration-line underline-offset-4 hover:text-white" @click="messages = []">Wyczyść rozmowę</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { useDialog } from '@utils/dialogs'
import EndpointDialog from '~/endpoint/EndpointDialog.vue'
import type { PlayerModel } from '~/core/models/player'

import type { GameSynchronization } from '@utils/synchronization'

const props = defineProps<{ player?: PlayerModel | null; synchronization: GameSynchronization }>()
const emit = defineEmits<{ close: []; connected: [player: PlayerModel] }>()
const importedPlayer = shallowRef<PlayerModel | null>(null)
const player = computed(() => props.player ?? importedPlayer.value)

function connectCharacter() {
  useDialog(EndpointDialog, { allowTemporary: true, assistantMode: true }, {
    callback: (imported, character) => {
      if (imported && character) {
        importedPlayer.value = character
        emit('connected', character)
      }
    }
  })
}
const question = ref('')
const loading = ref(false)
const messages = ref<{ role: 'user' | 'assistant'; content: string }[]>([])
const prompts = ['Co powinienem teraz rozwijać?', 'Jak poprawić moją postać?', 'Na czym skupić się w lochach?', 'Jak efektywnie rozwijać twierdzę?']

const knowledge = [
  { topic: 'SFTools — statystyki i profile', facts: 'Moduł statystyk przechowuje zsynchronizowane profile, historię zmian i szczegóły postaci. Analizuj poziom, klasę, atrybuty, ekwipunek i postępy.' },
  { topic: 'Symulatory', facts: 'SFTools zawiera symulatory walk, lochów, rajdów, hydry, zwierzaków, twierdzy, podziemi i wydarzeń. Rekomendacje powinny uwzględniać klasę, poziom i aktualny ekwipunek.' },
  { topic: 'Planowanie rozwoju', facts: 'Moduły planowania obejmują atrybuty, ekwipunek, kuźnię, album, kalendarz, zadania dzienne, plan budowy i analizator. Porównuj koszt, zysk i wpływ na postęp.' },
  { topic: 'Bestiariusz i wiki', facts: 'Bestiariusz oraz Wiki SFTools zawierają informacje o przeciwnikach, lochach, mechanikach i narzędziach. Gdy przekazany kontekst nie zawiera konkretnej wartości, nie zgaduj — wskaż odpowiedni moduł źródłowy.' },
  { topic: 'Poradniki społeczności', facts: 'W centrum SFTools dostępne są dodatkowe źródła społecznościowe, m.in. SF Poradnik, Guide Hub, Rune Bonuses i narzędzia planistyczne. Odróżniaj informacje potwierdzone od ogólnych sugestii.' }
]

function playerContext() {
  const p = player.value
  if (!p) return null
  const item = (value: unknown) => {
    if (!value || typeof value !== 'object') return null
    const v = value as { Name?: string; Type?: number; Level?: number; Damage?: { Min?: number; Max?: number } }
    return { name: v.Name ?? null, type: v.Type ?? null, level: v.Level ?? null, damage: v.Damage ? { min: v.Damage.Min, max: v.Damage.Max } : undefined }
  }
  return {
    name: p.Name, world: p.Prefix, class: p.Class, level: p.Level, honor: p.Honor, rank: p.Rank, armor: p.Armor,
    attributes: { strength: p.Strength?.Total, dexterity: p.Dexterity?.Total, intelligence: p.Intelligence?.Total, constitution: p.Constitution?.Total, luck: p.Luck?.Total },
    damage: { min: p.Damage?.Min, max: p.Damage?.Max },
    equipment: Object.fromEntries(Object.entries(p.Items ?? {}).map(([slot, value]) => [slot, item(value)])),
    potions: Array.isArray(p.Potions) ? p.Potions.map(v => ({ type: v.Type, size: v.Size })) : [],
    dungeons: p.Dungeons ? { normal: p.Dungeons.Normal?.length, shadow: p.Dungeons.Shadow?.length, class: p.Dungeons.Class?.length, tower: p.Dungeons.Tower } : undefined,
    pets: p.Pets ? { light: p.Pets.Light, shadow: p.Pets.Shadow, earth: p.Pets.Earth, fire: p.Pets.Fire, water: p.Pets.Water } : undefined,
    fortress: p.Fortress ? { level: p.Fortress.Fortress, academy: p.Fortress.Academy, gemMine: p.Fortress.GemMine } : undefined
  }
}

async function send() {
  const text = question.value.trim()
  if (!text || loading.value) return
  messages.value.push({ role: 'user', content: text })
  question.value = ''
  loading.value = true
  try {
    const response = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, character: playerContext(), knowledge })
    })
    const data = await response.json() as { answer?: string; error?: string }
    if (!response.ok || !data.answer) throw new Error(data.error || 'Nie udało się uzyskać odpowiedzi.')
    messages.value.push({ role: 'assistant', content: data.answer })
  } catch (error) {
    messages.value.push({ role: 'assistant', content: error instanceof Error ? error.message : 'Wystąpił nieznany błąd.' })
  } finally {
    loading.value = false
  }
}
</script>
