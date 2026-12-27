<template>
  <div>
    <div class="mb-1 grid grid-cols-16 gap-x-7 pb-3.5">
      <div class="col-span-5">
        <TimestampSelect v-model:timestamp="timestamp" v-model:reference="reference" :options="timestampOptions" @change="load" />
      </div>
      <div class="col-span-6 text-center">
        <SFHeading level="2" class="leading-none">{{ name }}</SFHeading>
        <span class="opacity-50">{{ links }}</span>
      </div>
      <div class="col-span-3 col-start-14 flex items-start gap-1">
        <SFTooltip :content="localize('copy.image')">
          <SFButton variant="outline" icon class="min-h-9.5 min-w-9.5" :aria-label="localize('copy.image')" :disabled="isSaving && 'loading'" @click="saveImage">
            <SFIcon name="file-image" />
          </SFButton>
        </SFTooltip>
        <SFTooltip :content="localize('copy.csv')">
          <SFButton variant="outline" icon class="min-h-9.5 min-w-9.5" :aria-label="localize('copy.csv')" @click="saveCSV">
            <SFIcon name="file-excel" />
          </SFButton>
        </SFTooltip>
        <SFTooltip :content="localize('share.title_short')">
          <SFButton variant="outline" icon class="min-h-9.5 min-w-9.5" :aria-label="localize('share.title_short')" @click="exportFile">
            <SFIcon name="share-nodes" />
          </SFButton>
        </SFTooltip>
        <SFTooltip :content="localize('copy.basic')">
          <SFButton variant="outline" icon class="min-h-9.5 min-w-9.5" :aria-label="localize('copy.basic')" @click="copyTable">
            <SFIcon name="copy-solid" />
          </SFButton>
        </SFTooltip>
        <SFTooltip :content="localize('copy.fight')">
          <SFButton variant="outline" icon class="min-h-9.5 min-w-9.5" :aria-label="localize('copy.fight')" @click="copySimulator">
            <SFIcon name="copy" />
          </SFButton>
        </SFTooltip>
        <ScriptButton :identifier="identifier" table="group" :assigned="assigned" :override="scriptOverride" @swap="swapScript" />
      </div>
    </div>
    <div ref="mobile-cards-ref" class="group-mobile-cards" aria-live="polite" />
    <table ref="table-ref" class="sftools-table" />
    <ContextMenu ref="menu-ref" :items="menuItems" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import SFButton from '@library/SFButton.vue'
import SFHeading from '@library/SFHeading.vue'
import SFIcon from '@library/SFIcon.vue'
import SFTooltip from '@library/SFTooltip.vue'
import { type SelectOption } from '@utils/components'
import { useDialog } from '@utils/dialogs'
import { formatDate } from '@utils/formatting'
import { useLocalize } from '@utils/localization'
import { copyJson, useSubmit } from '@utils/utils'
import { Exporter } from '~/core/exporter'
import { type GroupModel } from '~/core/models/group'
import { type PlayerModel } from '~/core/models/player'
import { ModelUtils } from '~/core/models/utils'
import { Site } from '~/core/site'
import { DatabaseManager, type GroupHistory } from '~/data/database-manager'
import ContextMenu from '~/pages/stats/components/ContextMenu.vue'
import ScriptButton from '~/pages/stats/components/ScriptButton.vue'
import TimestampSelect from '~/pages/stats/components/TimestampSelect.vue'
import ExportFileDialog from '~/pages/stats/dialogs/ExportFileDialog.vue'
import PlayerDetailDialog from '~/pages/stats/dialogs/PlayerDetailDialog.vue'
import { type ContextMenuItem, type StatsShowParams } from '~/pages/stats/stats'
import { TableType } from '~/script/commands'
import { Scripts } from '~/script/scripts'
import { GroupTableArray, TableController } from '~/script/table'

defineOptions({
  name: 'GroupView'
})

defineExpose({
  show,
  reload: load,
  get identifier() {
    return identifier.value
  }
})

const localize = useLocalize('stats')

const tableElement = useTemplateRef('table-ref')
const mobileCardsElement = useTemplateRef('mobile-cards-ref')
const menu = useTemplateRef('menu-ref')

const identifier = ref('')
const name = ref('')
const links = ref('')
const assigned = ref(false)
const scriptOverride = ref<string | null>(null)
const timestamp = ref(0)
const reference = ref(0)
const list = shallowRef<GroupModel[]>([])

let table: TableController
let group: GroupHistory | undefined

const timestampOptions = computed((): SelectOption<number>[] =>
  list.value.map((entry) => ({
    value: entry.Timestamp,
    label: formatDate(entry.Timestamp),
    description: entry.MembersPresent >= entry.MembersTotal ? undefined : `${entry.MembersPresent} / ${entry.MembersTotal}`
  }))
)

const menuItems = computed((): ContextMenuItem[] => [
  { label: localize('copy.player'), action: (source) => void copyJson(ModelUtils.toSimulatorData(getSourcePlayer(source))) },
  { label: localize('copy.player_companions'), action: (source) => void copyJson(ModelUtils.toSimulatorData(getSourcePlayer(source), true)) }
])

const { submit: saveImage, isSubmitting: isSaving } = useSubmit(async () => {
  const blob = await table.toImage((element) => {
    const body = element.querySelector('tbody') as HTMLTableSectionElement

    const row = document.createElement('tr')
    row.style.height = '2em'
    row.innerHTML = `<td colspan="${element.dataset.columnCount}" class="text-left" style="padding-left: 8px;">${formatDate(timestamp.value)}${timestamp.value != reference.value ? ` - ${formatDate(reference.value)}` : ''}</td>`

    if (element.classList.contains('sftools-table-fixed')) {
      body.firstElementChild?.after(row)
    } else {
      body.prepend(row)
    }
  })

  if (blob) {
    Exporter.png(blob, getFileName())
  }
})

onMounted(() => {
  table = new TableController(tableElement.value as HTMLTableElement, TableType.Group)
  table.subscribe('change', () => {
    table.bodyElement.insertAdjacentHTML('beforeend', '<tr style="height: 2em;"></tr>')
    queueMicrotask(renderMobileCards)
  })
  table.subscribe('inject', (element) => {
    const clickableElements = Array.from(element.querySelectorAll<HTMLElement>('[data-id]'))

    for (const clickableElement of clickableElements) {
      clickableElement.addEventListener('click', () => {
        useDialog(PlayerDetailDialog, { identifier: clickableElement.dataset.id as string, timestamp: timestamp.value, reference: reference.value || timestamp.value })
      })

      clickableElement.addEventListener('contextmenu', (event) => {
        event.preventDefault()
        event.stopPropagation()

        menu.value?.open(clickableElement)
      })
    }
  })
})

function getSourcePlayer(source: HTMLElement) {
  return DatabaseManager.getPlayer(source.dataset.id as string, timestamp.value) as PlayerModel
}

function getFileName() {
  return `${group?.Latest.Name}.${timestamp.value}${timestamp.value != reference.value ? `.${reference.value}` : ''}`
}

function getPlayerName(id: string) {
  return DatabaseManager.getPlayer(id, timestamp.value)?.Name ?? (DatabaseManager.getPlayer(id)?.Latest.Name || id)
}

function show(params: StatsShowParams) {
  identifier.value = params.identifier as string
  group = DatabaseManager.getGroup(identifier.value) as GroupHistory

  name.value = group.Latest.Name

  const linkedIdentifiers = DatabaseManager.getLinkedIdentifiers(identifier.value)
  links.value = linkedIdentifiers.join(' / ')

  list.value = Site.options.groups_empty ? group.List : group.List.filter((entry) => entry.MembersPresent)

  timestamp.value = list.value[0]?.Timestamp as number
  reference.value = (Site.options.always_prev ? list.value[1]?.Timestamp : undefined) || timestamp.value

  table.clearSorting()

  load()
}

function load() {
  const history = group as GroupHistory

  scriptOverride.value = null
  assigned.value = Scripts.isAssigned(identifier.value)

  table.setScript(Scripts.getAssignedContent(identifier.value, 'group'))

  const current = history[timestamp.value]
  const compare = history[reference.value]

  const joined = current.Members.filter((id) => !compare.Members.includes(id)).map(getPlayerName)
  const kicked = compare.Members.filter((id) => !current.Members.includes(id)).map(getPlayerName)

  const members: PlayerModel[] = []
  const missing: string[] = []

  for (const { LinkId: linkId, Name: memberName } of current.Players) {
    const player = DatabaseManager.getPlayer(linkId as string, timestamp.value)

    if (player) {
      members.push(player)
    } else {
      missing.push(memberName)
    }
  }

  const membersReferences: PlayerModel[] = []

  for (const member of members) {
    const player = DatabaseManager.getPlayer(member.LinkId)

    if (player) {
      const playerReference = DatabaseManager.getPlayer(member.LinkId, reference.value)

      if (playerReference) {
        membersReferences.push(playerReference)
      } else {
        const entry = [...player.List].reverse().find((entry) => entry.Timestamp >= reference.value && entry.Timestamp <= member.Timestamp)

        if (entry) {
          membersReferences.push(entry)
        }
      }
    } else {
      membersReferences.push(member)
    }
  }

  const entries = new GroupTableArray({
    joined,
    kicked,
    missing,
    timestamp: timestamp.value,
    reference: reference.value
  })

  for (const player of members) {
    entries.add(
      player,
      membersReferences.find((entry) => entry.LinkId == player.LinkId)
    )
  }

  table.setEntries(entries)

  table.refresh()
  renderMobileCards()
}

function renderMobileCards() {
  const root = mobileCardsElement.value
  const source = tableElement.value
  if (!root || !source) return

  root.replaceChildren()
  const rows = Array.from(source.querySelectorAll<HTMLTableRowElement>('tr.css-entry'))
  const headerRow = source.querySelectorAll<HTMLTableRowElement>('tr.headers')[1]
  const labels = headerRow ? Array.from(headerRow.cells).map((cell) => cell.textContent?.trim() || '') : []

  for (const row of rows) {
    const cells = Array.from(row.cells)
    const playerLink = row.querySelector<HTMLElement>('[data-id]')
    const card = document.createElement('article')
    card.className = 'group-mobile-card'

    const heading = document.createElement('div')
    heading.className = 'group-mobile-card-heading'
    const name = document.createElement('strong')
    name.textContent = playerLink?.textContent?.trim() || cells[1]?.textContent?.trim() || 'Członek gildii'
    heading.append(name)
    const number = document.createElement('span')
    number.textContent = cells[0]?.textContent?.trim() || ''
    heading.append(number)
    card.append(heading)

    const primary = document.createElement('div')
    primary.className = 'group-mobile-primary'
    const primaryIndexes = labels.map((label, index) => ({ label: label.toLowerCase(), index })).filter(({ label }) => /class|rank|level|main|con|portal/.test(label))
    for (const { index } of primaryIndexes) {
      const cell = cells[index]
      if (!cell || !cell.textContent?.trim()) continue
      const item = document.createElement('span')
      item.textContent = `${labels[index]}: ${cell.textContent.trim()}`
      primary.append(item)
    }
    card.append(primary)

    const details = document.createElement('details')
    details.className = 'group-mobile-details'
    const summary = document.createElement('summary')
    summary.textContent = 'Wszystkie statystyki'
    details.append(summary)
    const grid = document.createElement('dl')
    grid.className = 'group-mobile-stats'
    cells.forEach((cell, index) => {
      const label = labels[index] || (index === 0 ? 'Nr' : `Dane ${index + 1}`)
      const value = cell.textContent?.trim() || ''
      if (!value || index === 1 && playerLink) return
      const term = document.createElement('dt')
      term.textContent = label
      const data = document.createElement('dd')
      data.textContent = value
      grid.append(term, data)
    })
    details.append(grid)
    card.append(details)

    if (playerLink?.dataset.id) {
      card.classList.add('group-mobile-card-clickable')
      card.addEventListener('click', (event) => {
        if ((event.target as HTMLElement).closest('summary')) return
        useDialog(PlayerDetailDialog, { identifier: playerLink.dataset.id as string, timestamp: timestamp.value, reference: reference.value || timestamp.value })
      })
    }
    root.append(card)
  }

  const extraRows = Array.from(source.querySelectorAll<HTMLTableRowElement>('tr')).filter((row) => !row.classList.contains('css-entry') && !row.classList.contains('headers') && !row.hasAttribute('data-entry-injector'))
  const extraTexts = extraRows.map((row) => row.textContent?.replace(/\\s+/g, ' ').trim() || '').filter(Boolean)
  if (extraTexts.length) {
    const panel = document.createElement('section')
    panel.className = 'group-mobile-summary'
    const title = document.createElement('h3')
    title.textContent = 'Podsumowanie gildii'
    panel.append(title)
    for (const text of extraTexts) {
      const line = document.createElement('p')
      line.textContent = text
      panel.append(line)
    }
    root.append(panel)
  }
}

function swapScript(key: string) {
  if (scriptOverride.value == key) {
    scriptOverride.value = ''

    table.setScript(Scripts.getAssignedContent(identifier.value, 'group'))
  } else {
    scriptOverride.value = key

    table.setScript(Scripts.getContent(key))
  }

  table.refresh()
}

function copyTable() {
  const node = document.createElement('div')
  node.innerHTML = `${formatDate(timestamp.value)} - ${formatDate(reference.value)}`

  document.body.prepend(node)

  const range = document.createRange()
  range.selectNode(node)

  const tableRange = document.createRange()
  tableRange.selectNode(table.element)

  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
  selection?.addRange(tableRange)

  document.execCommand('copy')

  selection?.removeAllRanges()

  node.remove()
}

function copySimulator() {
  void copyJson(table.getArray().map((entry) => ModelUtils.toSimulatorData(entry.current as PlayerModel)))
}

async function saveCSV() {
  Exporter.csv(await table.toCSV(), getFileName())
}

function exportFile() {
  const createExport = (timestamps: number[]) => () => DatabaseManager.export(null, timestamps, (player) => player.group == identifier.value)

  useDialog(ExportFileDialog, {
    files: {
      currentWithReference: createExport([timestamp.value, reference.value]),
      current: createExport([timestamp.value]),
      last: createExport(list.value.slice(0, 1).map((entry) => entry.Timestamp)),
      last5: createExport(list.value.slice(0, 5).map((entry) => entry.Timestamp)),
      all: createExport(list.value.map((entry) => entry.Timestamp))
    },
    filesPrefix: (DatabaseManager.getAny(identifier.value) as GroupHistory).Latest.Identifier
  })
}
</script>


<style>
.group-mobile-cards { display: none; }
@media (max-width: 767px) {
  .group-mobile-cards { display: grid; gap: 0.75rem; margin: 0.5rem 0 1rem; }
  :deep(.sftools-table) { display: none !important; }
  .group-mobile-card, .group-mobile-summary { min-width: 0; padding: 0.85rem; border: 1px solid rgb(255 255 255 / 0.14); border-radius: 0.8rem; background: #1b1c1d; box-shadow: 0 3px 12px rgb(0 0 0 / 0.18); }
  .group-mobile-card-clickable { cursor: pointer; }
  .group-mobile-card-heading { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; padding-bottom: 0.55rem; border-bottom: 1px solid rgb(255 255 255 / 0.12); }
  .group-mobile-card-heading strong { min-width: 0; overflow-wrap: anywhere; color: #ffa500; font-size: 1.05rem; }
  .group-mobile-card-heading span { flex: 0 0 auto; color: rgb(255 255 255 / 0.55); font-size: 0.8rem; }
  .group-mobile-primary { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.65rem; }
  .group-mobile-primary span { padding: 0.25rem 0.45rem; border-radius: 0.4rem; background: rgb(255 165 0 / 0.1); color: rgb(255 255 255 / 0.9); font-size: 0.78rem; }
  .group-mobile-details { margin-top: 0.7rem; }
  .group-mobile-details summary { padding: 0.35rem 0; color: #ffa500; font-size: 0.85rem; font-weight: 700; cursor: pointer; }
  .group-mobile-stats { display: grid; grid-template-columns: minmax(0, 1fr) minmax(4rem, auto); gap: 0.35rem 0.75rem; margin: 0.55rem 0 0; font-size: 0.82rem; }
  .group-mobile-stats dt { color: rgb(255 255 255 / 0.58); overflow-wrap: anywhere; }
  .group-mobile-stats dd { margin: 0; text-align: right; overflow-wrap: anywhere; font-weight: 700; }
  .group-mobile-summary h3 { margin: 0 0 0.55rem; color: #ffa500; font-weight: 700; }
  .group-mobile-summary p { margin: 0.35rem 0; font-size: 0.82rem; line-height: 1.45; overflow-wrap: anywhere; }
}
</style>
