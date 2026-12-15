import './bootstrap'

function record(event, tool) {
    const url = document.querySelector('meta[name=engagement]')?.content
    const csrf = document.querySelector('meta[name=csrf-token]')?.content
    if (!url || !csrf) return
    fetch(`${url}/${event}/${tool}`, {
        method: 'POST',
        keepalive: true,
        referrerPolicy: 'no-referrer',
        headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
    }).catch(() => {}) // Analytics must not delay links or downloads.
}

document.addEventListener('click', (e) => {
    if (e.target.closest('[data-contact]')) record('contact', 'site')
})

// Live apps run on separate origins. Count their contact link here with the site's CSRF token.
if (location.hash === '#from-ai-lab' && document.querySelector('main .contact')) {
    history.replaceState(history.state, '', location.pathname + location.search)
    record('contact', 'site')
}

async function initSample() {
    const root = document.querySelector('[data-sample],[data-workspace]')
    if (!root || root.dataset.mounted) return
    root.dataset.mounted = 'true'
    const { mountSample, mountWorkspace } = await import('./retail')
    if (!root.hasAttribute('data-workspace')) return mountSample(root, record)
    mountWorkspace(root)
    window.addEventListener('pageshow', e => { if (e.persisted) mountWorkspace(root) })
}
initSample()
document.addEventListener('livewire:navigated', initSample)
