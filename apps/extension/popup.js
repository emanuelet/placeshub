const extensionApi = globalThis.browser ?? globalThis.chrome
const $ = (id) => document.getElementById(id)

function renderLists(lists, selectedListIds) {
  const container = $('lists')
  container.replaceChildren()
  if (!lists?.length) return
  const heading = document.createElement('h2')
  heading.textContent = 'Lists to synchronize'
  container.append(heading)
  for (const list of lists) {
    const label = document.createElement('label')
    label.className = 'list'
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.value = list.sourceListId
    box.checked = !Array.isArray(selectedListIds) || selectedListIds.includes(list.sourceListId)
    box.addEventListener('change', async () => {
      const checked = [...container.querySelectorAll('input:checked')].map((input) => input.value)
      await extensionApi.storage.local.set({ selectedListIds: checked })
    })
    label.append(box, document.createTextNode(list.title))
    container.append(label)
  }
}

const STALE_PROGRESS_MS = 2 * 60 * 1000
let syncing = false

function renderProgress(progress) {
  const fresh = Boolean(progress) && Date.now() - progress.updatedAt < STALE_PROGRESS_MS
  const active = fresh || syncing
  $('progress').hidden = !active
  $('sync').disabled = active
  $('sync').classList.toggle('busy', active)
  $('sync').textContent = active ? 'Syncing…' : 'Sync now'
  if (!active) return
  const bar = $('progressBar')
  if (fresh && progress.total > 0) {
    bar.max = progress.total
    bar.value = progress.done
  } else {
    bar.removeAttribute('value') // indeterminate
  }
  $('progressLabel').textContent = fresh ? progress.label : 'Starting…'
}

async function refreshProgress() {
  const { syncProgress } = await extensionApi.storage.local.get('syncProgress')
  renderProgress(syncProgress)
}

async function refresh() {
  const { appUrl, token, availableLists, selectedListIds, lastSync } =
    await extensionApi.storage.local.get([
      'appUrl',
      'token',
      'availableLists',
      'selectedListIds',
      'lastSync',
    ])
  $('connection').textContent =
    appUrl && token ? `Connected to ${appUrl}` : 'Not connected. Open settings to connect.'
  renderLists(availableLists, selectedListIds)
  $('lastSync').textContent = lastSync
    ? `${lastSync.at}: ${
        lastSync.error ||
        lastSync.results
          ?.map(
            (r) =>
              `${r.title}: ${r.error || `${r.imported} places, ${r.enriched ?? 0} enriched, ${r.removed} removed${r.detailsUnavailable ? '; open a place’s full detail card in Google Maps to enable enrichment' : ''}${r.detailFailures ? `, ${r.detailFailures} details unavailable` : ''}`}`,
          )
          .join('\n')
      }`
    : 'No sync yet'
  await refreshProgress()
}

$('settings').addEventListener('click', async () => {
  try {
    await extensionApi.runtime.openOptionsPage()
  } catch (error) {
    $('status').textContent = String(error)
  }
})

$('sync').addEventListener('click', async () => {
  $('status').textContent = ''
  syncing = true
  renderProgress(null)
  try {
    const result = await extensionApi.runtime.sendMessage({ type: 'SYNC_NOW' })
    $('status').textContent = result.error || 'Sync finished; see results below.'
    await refresh()
  } catch (error) {
    $('status').textContent = String(error)
  } finally {
    syncing = false
    await refreshProgress()
  }
})

extensionApi.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.syncProgress) renderProgress(changes.syncProgress.newValue)
  if (
    area === 'local' &&
    Object.keys(changes).some((key) =>
      ['appUrl', 'token', 'availableLists', 'selectedListIds', 'lastSync'].includes(key),
    )
  ) {
    refresh().catch((error) => {
      $('status').textContent = String(error)
    })
  }
})

refresh().catch((error) => {
  $('status').textContent = String(error)
})
