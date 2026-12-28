<template>
  <div class="min-h-dvh text-shadow-[0_0_10px_black]">
    <div class="fixed inset-0 -z-20 bg-page bg-[url(/res/backgrounds/request.webp)] bg-cover bg-center bg-blend-overlay" />
    <img :src="IMAGE" alt="" width="300" class="fixed bottom-0 left-8 -z-10" />

    <Page :opaque="false" width="1440px">
      <template #nav-left>
        <CharacterSynchronization v-if="synchronization.isAvailable" :synchronization="synchronization" :pausable="false" />
      </template>

      <template #nav-right>
        <SFButton v-if="!showCredits" variant="outline" @click="assistantOpen = !assistantOpen">
          <SFIcon name="message" class="mr-2" /> Asystent AI
        </SFButton>
        <SFButton v-if="!showCredits" variant="ghost" icon :title="managing ? localize('manage_done') : localize('manage')" :aria-label="managing ? localize('manage_done') : localize('manage')" :aria-pressed="managing" @click="managing = !managing">
          <SFIcon :name="managing ? 'star-solid' : 'star'" :class="{ 'text-accent': managing }" />
        </SFButton>
      </template>

      <SFButton v-if="!showCredits" class="fixed bottom-5 right-4 z-40 shadow-xl md:hidden" variant="outline" @click="assistantOpen = !assistantOpen">
        <SFIcon name="message" class="mr-2" /> Asystent AI
      </SFButton>

      <AssistantPanel v-if="assistantOpen && !showCredits" :player="synchronization.player ?? assistantPlayer" :synchronization="synchronization" @connected="assistantPlayer = $event" @close="assistantOpen = false" />
      <IndexCredits v-if="showCredits" />
      <section v-else class="mx-auto w-full max-w-[1440px]">
        <div class="mb-6 overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-2xl shadow-black/30">
          <div class="flex flex-col gap-5 p-5 sm:p-7 xl:flex-row xl:items-end xl:justify-between">
            <div class="max-w-3xl">
              <span class="text-xs font-black tracking-[0.24em] text-accent uppercase">S&F Intelligence</span>
              <h1 class="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Centrum dowodzenia</h1>
              <p class="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">Wszystkie narzędzia SFTools w jednym miejscu. Wybierz kategorię z menu lub otwórz narzędzie bezpośrednio z pulpitu.</p>
            </div>
            <div class="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
              <div class="rounded-xl border border-line bg-page/70 px-4 py-3">
                <span class="block text-2xl font-black text-white">{{ tools.length }}</span>
                <span class="text-xs text-muted">narzędzi</span>
              </div>
              <div class="rounded-xl border border-line bg-page/70 px-4 py-3">
                <span class="block text-2xl font-black text-white">{{ favoriteTools.length }}</span>
                <span class="text-xs text-muted">ulubionych</span>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-2 border-t border-line bg-page/40 px-5 py-3 sm:px-7">
            <a v-for="group in GROUPS" :key="group" :href="`#tools-${group}`" class="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-bold text-muted transition hover:border-accent/60 hover:text-white">{{ localize(`groups.${group}`) }}</a>
          </div>
        </div>

        <div class="grid grid-cols-1 items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:gap-7">
          <aside class="rounded-2xl border border-line bg-surface/85 p-3 shadow-xl shadow-black/20 lg:sticky lg:top-20">
            <div class="px-3 pb-3 pt-2 text-xs font-black tracking-[0.16em] text-muted uppercase">Nawigacja</div>
            <nav class="grid grid-cols-2 gap-2 lg:grid-cols-1">
              <a v-for="group in GROUPS" :key="group" :href="`#tools-${group}`" class="flex min-h-11 items-center rounded-xl border border-transparent px-3 py-2 text-sm font-semibold text-white transition hover:border-line hover:bg-page/70 hover:text-accent">{{ localize(`groups.${group}`) }}</a>
            </nav>
            <div class="mt-4 border-t border-line pt-4">
              <div class="px-3 text-xs font-black tracking-[0.16em] text-muted uppercase">Skróty</div>
              <p class="px-3 pt-2 text-xs leading-relaxed text-muted">Użyj gwiazdki w prawym górnym rogu, aby przypiąć najczęściej używane narzędzia.</p>
            </div>
          </aside>

          <div class="min-w-0 space-y-8">
            <section v-if="favoriteTools.length" id="tools-favorites" class="scroll-mt-24">
              <div class="mb-3 flex items-center justify-between gap-3">
                <h2 class="text-lg font-black tracking-wide text-white">Ulubione</h2>
                <span class="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">{{ favoriteTools.length }}</span>
              </div>
              <TransitionGroup move-class="transition-[transform] duration-300 ease-out" enter-from-class="opacity-0" enter-active-class="transition-opacity duration-200" class="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                <ToolCard
                  v-for="tool in favoriteTools"
                  :key="`favorite-${tool.href}`"
                  :href="getAddress(tool)"
                  :title="tool.title"
                  :author="tool.author"
                  :description="tool.description"
                  :picture="tool.picture"
                  :icon="tool.icon"
                  :wip="tool.wip"
                  :external="tool.external"
                  :favorite="true"
                  :managing="managing"
                  :movable="true"
                  :dragging="dragged === `favorite-${tool.href}`"
                  @favorite="toggleFavorite(tool.href)"
                  @pointerdown="startDrag($event, { key: `favorite-${tool.href}`, tool, top: true })"
                  @keydown="moveFavorite($event, { key: `favorite-${tool.href}`, tool, top: true })"
                />
              </TransitionGroup>
            </section>

            <section v-for="group in GROUPS" :id="`tools-${group}`" :key="group" class="scroll-mt-24">
              <div class="mb-3 flex items-center gap-3 border-b border-line pb-3">
                <h2 class="text-lg font-black tracking-wide text-white">{{ localize(`groups.${group}`) }}</h2>
                <span class="h-px flex-1 bg-line" />
                <span class="rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">{{ tools.filter(tool => tool.group === group).length }}</span>
              </div>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                <ToolCard
                  v-for="tool in tools.filter(tool => tool.group === group)"
                  :key="tool.href"
                  :href="getAddress(tool)"
                  :title="tool.title"
                  :author="tool.author"
                  :description="tool.description"
                  :picture="tool.picture"
                  :icon="tool.icon"
                  :wip="tool.wip"
                  :external="tool.external"
                  :favorite="favorites.includes(tool.href)"
                  :managing="managing"
                  @favorite="toggleFavorite(tool.href)"
                />
              </div>
            </section>
          </div>
        </div>
      </section>

      <template #footer-left>
        <SFParagraph v-if="BUILD_INFO">
          v{{ MAJOR_VERSION }}.{{ BUILD_INFO.version }}
          <br />
          Last updated on {{ formatDate(BUILD_INFO.timestamp) }} - {{ BUILD_INFO.message }}
        </SFParagraph>
      </template>

      <template #footer-right>
        <FooterLink icon="trophy" @click="toggleCredits">
          {{ localize('toggle') }}
        </FooterLink>
        <FooterLink icon="basket-shopping" href="https://home.sfgame.net">
          <span v-html="localize('footer.webshop#')" />
        </FooterLink>
        <span class="flex items-center gap-1.5">
          <FooterLink icon="language" href="https://crowdin.com/project/sftools">
            {{ localize('footer.crowdin') }}
          </FooterLink>
          &bull;
          <FooterLink icon="screwdriver-wrench" href="https://beta.sftools.mar21.eu">
            {{ localize('footer.beta') }}
          </FooterLink>
        </span>
        <FooterCopyright />
        <span v-html="localize('footer.notice#')" />
      </template>
    </Page>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef } from 'vue'
import SFButton from '@library/SFButton.vue'
import SFHeading from '@library/SFHeading.vue'
import SFIcon from '@library/SFIcon.vue'
import SFParagraph from '@library/SFParagraph.vue'
import { useLocalize } from '@utils/localization'
import { useGameSynchronization, withSynchronizationParameter } from '@utils/synchronization'
import { useInterval } from '@utils/utils'
import IndexCredits from './components/IndexCredits.vue'
import AssistantPanel from '~/integration/AssistantPanel.vue'
import ToolCard from './components/ToolCard.vue'
import { TOOLS } from './tools'
import { MODULE_VERSION_MAJOR, Site } from '~/core/site'
import CharacterSynchronization from '~/integration/CharacterSynchronization.vue'
import FooterCopyright from '~/pages/components/FooterCopyright.vue'
import FooterLink from '~/pages/components/FooterLink.vue'
import Page from '~/pages/Page.vue'

defineOptions({
  name: 'IndexPage'
})

type IndexTool = {
  key: string
  href: string
  title: string
  author?: string
  description?: string
  picture?: string
  icon?: string
  wip?: boolean
  group: string
  external: boolean
}

type IndexEntry = {
  key: string
  group?: string
  tool?: IndexTool
  top?: boolean
}

const IMAGE = (() => {
  if (!Site.options.event_sleep_paralysis_demon && Math.random() < 0.05) {
    Site.options.event_sleep_paralysis_demon = true

    return '/res/goblin.png'
  } else if (Site.isEvent('winter')) {
    return '/res/drvcs_winter.png'
  } else if (Site.isEvent('halloween')) {
    return '/res/drvcs_halloween.png'
  } else {
    return '/res/drvcs.png'
  }
})()

const MAJOR_VERSION = MODULE_VERSION_MAJOR

const BUILD_INFO = __BUILD_INFO__

const localize = useLocalize('index')

const synchronization = useGameSynchronization({
  snapshot: (player) => [player.Identifier, player.Name, player.Class, player.Race, player.Gender, player.Face, player.Level, player.Underworld?.GoldPit, player.Underworld?.GoldPitGold, player.Underworld?.GoldPitTimestamp]
})

const showCredits = ref(false)
const assistantOpen = ref(false)
const assistantPlayer = shallowRef<import('~/core/models/player').PlayerModel | null>(null)

const managing = ref(false)

const favorites = ref(Site.options.favorite_tools)

const tools = computed<IndexTool[]>(() =>
  TOOLS.map((tool) => {
    if (tool.group === 'community') {
      return { key: tool.key, href: tool.href, title: localize(`${tool.key}.title`), author: tool.author, description: localize(`${tool.key}.desc`), icon: tool.icon, group: tool.group, external: true }
    } else {
      return {
        key: tool.key,
        href: tool.href,
        title: localize(`${tool.key}.title`),
        author: tool.author,
        description: localize(`${tool.key}.desc`),
        picture: tool.icon ? undefined : `/res/tools/${tool.key}.webp`,
        icon: tool.icon,
        wip: tool.wip,
        group: tool.group,
        external: tool.external === true || tool.href.startsWith('https://')
      }
    }
  })
)

const favoriteTools = computed(() => favorites.value.map((href) => tools.value.find((tool) => tool.href === href)).filter((tool) => tool !== undefined))

const GROUPS = ['simulators', 'planning', 'community', 'info']

const entries = computed<IndexEntry[]>(() => [...favoriteTools.value.map((tool) => ({ key: `favorite-${tool.href}`, tool, top: true })), ...GROUPS.flatMap((group) => [{ key: `heading-${group}`, group }, ...tools.value.filter((tool) => tool.group === group).map((tool) => ({ key: tool.href, tool }))])])

const now = ref(Date.now())

useInterval(() => (now.value = Date.now()), 60 * 1000)

function getGoldPitAddress(href: string) {
  const underworld = synchronization.player?.Underworld
  if (!synchronization.player || !underworld?.GoldPit) return href

  const hours = Math.max(0, now.value - (underworld.GoldPitTimestamp ?? 0)) / 3600000
  const gold = Math.min(underworld.GoldPitMax ?? 0, (underworld.GoldPitGold ?? 0) + (underworld.GoldPitHourly ?? 0) * hours)

  const url = new URL(href)

  url.searchParams.set('playerLevel', String(synchronization.player.Level))
  url.searchParams.set('goldPitLevel', String(underworld.GoldPit))
  url.searchParams.set('goldPitFillLevel', String(Math.floor(gold)))

  if (synchronization.player.Data.prefix.endsWith('_us')) {
    url.searchParams.set('timeZone', 'America/New_York')
  }

  return url.href
}

function getAddress(tool: IndexTool) {
  if (tool.key === 'gold_pit') {
    return getGoldPitAddress(tool.href)
  } else if (tool.group === 'simulators' || tool.group === 'planning') {
    return withSynchronizationParameter(tool.href)
  } else {
    return tool.href
  }
}

function toggleFavorite(href: string) {
  favorites.value = favorites.value.includes(href) ? favorites.value.filter((entry) => entry !== href) : [...favorites.value, href]
  Site.options.favorite_tools = favorites.value
}

const dragged = ref<string>()

function startDrag(event: PointerEvent, entry: IndexEntry) {
  if (!managing.value || !entry.top || entry.tool === undefined || event.button !== 0) {
    return
  }

  const href = entry.tool.href
  const element = event.currentTarget as HTMLElement
  const order = favoriteTools.value.map((tool) => tool.href)
  const slots = Array.from(element.parentElement?.children ?? [])
    .slice(0, order.length)
    .map((child) => {
      const rect = child.getBoundingClientRect()

      return { left: rect.left + window.scrollX, top: rect.top + window.scrollY, right: rect.right + window.scrollX, bottom: rect.bottom + window.scrollY }
    })

  let index = order.indexOf(href)
  let pointerX = event.pageX
  let pointerY = event.pageY

  const grabX = pointerX - slots[index].left
  const grabY = pointerY - slots[index].top

  function place() {
    element.style.translate = `${pointerX - grabX - slots[index].left}px ${pointerY - grabY - slots[index].top}px`
  }

  function blockClick(clickEvent: MouseEvent) {
    clickEvent.stopPropagation()
    clickEvent.preventDefault()
  }

  function move(moveEvent: PointerEvent) {
    pointerX = moveEvent.pageX
    pointerY = moveEvent.pageY

    if (dragged.value === undefined) {
      if (Math.hypot(pointerX - event.pageX, pointerY - event.pageY) < 6) {
        return
      }

      dragged.value = entry.key
      element.style.transition = ''
    }

    const target = slots.findIndex((slot) => pointerX >= slot.left && pointerX <= slot.right && pointerY >= slot.top && pointerY <= slot.bottom)

    if (target === -1 || target === index) {
      place()
    } else {
      order.splice(index, 1)
      order.splice(target, 0, href)
      index = target
      favorites.value = [...order]
      void nextTick(place)
    }
  }

  function stop() {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', stop)
    window.removeEventListener('pointercancel', stop)

    if (dragged.value !== undefined) {
      window.addEventListener('click', blockClick, true)
      setTimeout(() => window.removeEventListener('click', blockClick, true))

      element.style.transition = 'translate 200ms ease-out'
      element.style.translate = ''
      setTimeout(() => (element.style.transition = ''), 200)

      dragged.value = undefined
      Site.options.favorite_tools = favorites.value
    }
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', stop)
  window.addEventListener('pointercancel', stop)
}

function moveFavorite(event: KeyboardEvent, entry: IndexEntry) {
  if (!managing.value || !entry.top || entry.tool === undefined || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) {
    return
  }

  const href = entry.tool.href
  const order = favoriteTools.value.map((tool) => tool.href)
  const index = order.indexOf(href)
  const target = index + (event.key === 'ArrowLeft' ? -1 : 1)

  if (target >= 0 && target < order.length) {
    const button = event.target as HTMLElement

    event.preventDefault()
    order.splice(index, 1)
    order.splice(target, 0, href)
    favorites.value = order
    Site.options.favorite_tools = order
    void nextTick(() => button.focus())
  }
}

function toggleCredits() {
  showCredits.value = !showCredits.value
}

function formatDate(timestamp: number) {
  return new Date(timestamp).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' }).replace(' at', '')
}
</script>
