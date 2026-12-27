<template>
  <header class="fixed inset-x-0 top-0 z-30 flex min-h-16 items-center gap-3 border-b border-line bg-surface/95 px-3.5 py-2 shadow-lg shadow-black/20 backdrop-blur-xl md:px-6" :class="props.opaque ? 'bg-surface shadow-lg shadow-black/30' : ''">
    <a v-if="props.link" :href="withSynchronizationParameter('index.html')" class="shrink-0 rounded-xl px-3 py-2 text-lg font-black tracking-wide text-white transition hover:bg-surface-hover hover:text-accent">SFTools</a>
    <span v-else class="shrink-0 rounded-xl px-3 py-2 text-lg font-black tracking-wide text-white">SFTools</span>
    <nav class="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto overscroll-x-contain whitespace-nowrap py-1 [scrollbar-width:thin]">
      <slot name="nav-left" />
    </nav>
    <div v-if="slots['nav-right']" class="ml-auto flex shrink-0 items-center gap-1.5 max-md:hidden">
      <slot name="nav-right" />
    </div>
    <LocalePicker :class="{ 'ml-auto': !slots['nav-right'] }" />
  </header>

  <div class="max-md:flex max-md:min-h-dvh max-md:flex-col">
    <main class="mx-auto w-full px-3 pt-24 pb-20 sm:px-5 md:max-w-[calc(var(--page-width)+2rem)] md:px-6" :style="{ '--page-width': props.width }">
      <slot />
    </main>
    <footer v-if="slots['footer-left'] || slots['footer-right']" class="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between gap-4 p-3 text-xs text-muted text-shadow-[0_0_10px_black] max-md:static max-md:flex-col max-md:items-center">
      <div class="w-1/3 max-md:w-full max-md:text-center [&_a]:pointer-events-auto">
        <slot name="footer-left" />
      </div>
      <div class="flex w-1/3 flex-col items-end gap-0.5 text-right max-md:w-full max-md:items-center max-md:text-center">
        <slot name="footer-right" />
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { withSynchronizationParameter } from '@utils/synchronization'
import LocalePicker from './components/LocalePicker.vue'

defineOptions({
  name: 'Page'
})

const props = withDefaults(
  defineProps<{
    /**
     * Gives the header a background and shadow
     */
    opaque?: boolean
    /**
     * Maximum width of the content as a CSS length
     */
    width?: string
    /**
     * Makes SFTools title a link to the index page
     */
    link?: boolean
  }>(),
  {
    opaque: true,
    width: '1127px',
    link: true
  }
)

const slots = defineSlots<{
  /**
   * Content of the page
   */
  default(): unknown
  /**
   * Left side of the footer, shown above the right side on phones
   */
  'footer-left'?(): unknown
  /**
   * Right side of the footer, usually links and copyright
   */
  'footer-right'?(): unknown
  /**
   * Items shown in the header after the title
   */
  'nav-left'?(): unknown
  /**
   * Items shown on the right side of the header, before the language picker
   */
  'nav-right'?(): unknown
}>()
</script>
