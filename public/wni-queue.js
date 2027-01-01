(() => {
    const client = document.currentScript
    const mode = client?.dataset.wniMode
    if (mode !== 'waiting' && mode !== 'active') return

    const waiting = mode === 'waiting'
    const status = waiting ? document.querySelector('[data-wni-status]') : null
    const endpoint = waiting ? 'join' : 'heartbeat'
    const interval = waiting ? 20_000 : 30_000
    const jitter = waiting ? 4_000 : 10_000
    const initialLeaseMs = Number(client.dataset.wniLeaseMs) || 0
    const pageAge = performance.now()
    const navigationStarted = Date.now() - pageAge
    const navigation = waiting ? performance.getEntriesByType?.('navigation')?.[0] : null
    const waitingResponseMs = navigation?.responseStart ? navigation.responseStart - navigation.requestStart : pageAge
    let timer
    let request
    let gameOpensAt = null
    let waitedForSlot = false
    let lastCheck = 0
    let lastHeartbeat = 0
    let failures = 0
    let paused = false
    let stopped = false

    function schedule(delay) {
        clearTimeout(timer)
        if (paused || stopped) return

        if (gameOpensAt === null) {
            timer = setTimeout(check, delay)
            return
        }

        timer = setTimeout(() => {
            stopped = true
            location.reload()
        }, Math.max(0, gameOpensAt - Date.now()))
    }

    function show(message) {
        if (status && status.textContent !== message) status.textContent = message
    }

    function initialBudget() {
        // Leave room for a request and retry, even when reloading a nearly expired lease.
        return Math.max(0, initialLeaseMs - (Date.now() - navigationStarted) - 25_000)
    }

    function firstJoinDelay() {
        if (waitingResponseMs <= 1_200) return Math.random() * 400

        const joinAt = Math.min(32_000, Math.max(9_500, 8_000 + waitingResponseMs))
        return Math.max(0, joinAt - performance.now()) + Math.random() * 1_800
    }

    function gameOpenDelay() {
        if (waitedForSlot || waitingResponseMs <= 1_200 || Date.now() - lastCheck <= 2_500) return 0

        // Let the remaining admission requests reach workers before loading the next documents.
        const remaining = 26_000 - performance.now()
        return remaining > 0 ? remaining + Math.random() * 2_500 : 0
    }

    function resume() {
        if (gameOpensAt !== null) {
            schedule(0)
            return
        }

        if (waiting) {
            schedule(lastCheck ? Math.random() * 2_000 : firstJoinDelay())
            return
        }

        const budget = lastHeartbeat ? Math.max(0, 60_000 - (Date.now() - lastHeartbeat)) : initialBudget()
        schedule(Math.random() * Math.min(8_000, budget))
    }

    async function check() {
        if (paused || stopped || request) return

        lastCheck = Date.now()
        const connection = new AbortController()
        request = connection
        const timeout = setTimeout(() => connection.abort(), 10_000)
        let delay = interval + Math.random() * jitter

        try {
            const response = await fetch(`/wni-simulator/_queue/${endpoint}`, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { Accept: 'application/json', 'X-WNI-Queue': '1' },
                signal: connection.signal,
            })

            if (response.redirected) {
                const destination = new URL(response.url)
                if (destination.origin !== location.origin || destination.pathname !== '/portfolio') {
                    throw new Error('Unexpected queue redirect')
                }
                stopped = true
                location.replace('/portfolio')
                return
            }

            if (waiting && response.status === 403) {
                show(status?.dataset.cookies)
                stopped = true
                return
            }

            if (waiting) {
                if (!response.ok) throw new Error('Queue check failed')
                const { state, position } = await response.json()
                if (state === 'active') {
                    show(status?.dataset.opening)
                    gameOpensAt = Date.now() + gameOpenDelay()
                    return
                }
                if (state !== 'waiting' || !Number.isInteger(position) || position < 1) {
                    throw new Error('Invalid queue status')
                }
                waitedForSlot = true
                show(status?.dataset.position.replace('{position}', position))
            } else if (response.status === 409 || response.status === 403) {
                stopped = true
                const atEntry = location.pathname === '/wni-simulator/' || location.pathname === '/wni-simulator/index.html'
                location.replace(`/wni-simulator/${atEntry ? location.search : ''}`)
                return
            } else if (response.status !== 204) {
                throw new Error('Heartbeat failed')
            } else {
                lastHeartbeat = lastCheck
            }

            failures = 0
        } catch {
            if (!paused) {
                failures = Math.min(failures + 1, 4)
                delay = Math.min(5_000 * 2 ** (failures - 1), waiting ? 30_000 : 25_000) + Math.random() * jitter
                show(status?.dataset.retrying)
            }
        } finally {
            clearTimeout(timeout)
            request = undefined
            schedule(delay)
        }
    }

    window.addEventListener('pagehide', () => {
        paused = true
        clearTimeout(timer)
        request?.abort()
    })

    window.addEventListener('pageshow', (event) => {
        if (!event.persisted) return
        paused = false
        resume()
    })

    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && Date.now() - lastCheck >= interval) resume()
    })

    if (waiting) {
        schedule(firstJoinDelay())
    } else {
        // Stagger the first heartbeat and let the initial game downloads finish first.
        const upper = Math.min(55_000, initialBudget())
        const lower = Math.min(25_000, upper / 2)
        schedule(lower + Math.random() * (upper - lower))
    }
})()
