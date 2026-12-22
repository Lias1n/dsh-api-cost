const KEY = 'apiCost'

const DEFAULT_PRICES = {
  'deepseek-flash': { hit: 0.006, miss: 0.3, out: 1.2 },
  'deepseek-v4-pro': { hit: 0.044, miss: 1.32, out: 3.96 },
}

export const inject = ['sessionProjections', 'webServer']

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function schema(check) {
  return {
    parse(value) {
      if (!check(value)) {
        throw new Error('invalid apiCost projection state')
      }
      return value
    },
    safeParse(value) {
      try {
        return { success: true, data: this.parse(value) }
      } catch (error) {
        return { success: false, error }
      }
    },
  }
}

const stateSchema = schema((value) => isObject(value)
  && isObject(value.days)
  && typeof value.total === 'number'
  && typeof value.inherited === 'number'
  && (value.model === null || typeof value.model === 'string')
  && (value.last === null || (isObject(value.last)
    && typeof value.last.turn === 'number'
    && typeof value.last.step === 'number'
    && typeof value.last.cost === 'number'
    && typeof value.last.day === 'string'))
  && isObject(value.view)
  && isObject(value.view.days)
  && typeof value.view.total === 'number')

const viewSchema = schema((value) => isObject(value)
  && isObject(value.days)
  && typeof value.total === 'number')

function pad(value) {
  return String(value).padStart(2, '0')
}

function dateKey(ms) {
  const date = new Date(ms)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Peak: weekdays 01:00–04:00 and 06:00–10:00 UTC; everything else is half price. */
function isPeak(ms) {
  const date = new Date(ms)
  const weekday = date.getUTCDay() >= 1 && date.getUTCDay() <= 5
  const hour = date.getUTCHours()
  return weekday && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10))
}

function num(value) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

function usageOf(event) {
  if (event.type === 'assistant/message' && event.data && event.data.usage) {
    return event.data.usage
  }
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') {
    return undefined
  }
  const stream = event.data && event.data.stream
  if (!Array.isArray(stream)) {
    return undefined
  }
  for (let index = stream.length - 1; index >= 0; index -= 1) {
    const record = stream[index]
    if (record && record.type === 'chunk' && record.chunk && record.chunk.type === 'usage' && record.chunk.usage) {
      return record.chunk.usage
    }
  }
  return undefined
}

function priceOf(model, usage, at, prices) {
  const price = model ? prices[model] : undefined
  if (!isObject(price)) {
    return 0
  }
  const hit = num(usage.cacheReadTokens)
  const miss = num(usage.inputTokens) + num(usage.cacheWriteTokens)
  const out = num(usage.outputTokens)
  const usd = (hit * num(price.hit) + miss * num(price.miss) + out * num(price.out)) / 1_000_000
  return usd * (isPeak(at) ? 1 : 0.5)
}

function initialState(header, inheritedEventCount) {
  const inherited = Number(inheritedEventCount)
  return {
    days: {},
    total: 0,
    last: null,
    model: null,
    inherited: Number.isFinite(inherited) && inherited > 0 ? inherited : 0,
    view: { days: {}, total: 0 },
  }
}

function applyEvent(state, event, prices) {
  let next = state
  if (event.type === 'request/header') {
    const model = event.data && event.data.header && event.data.header.config && event.data.header.config.model
    if (typeof model === 'string' && model !== next.model) {
      next = { ...next, model }
    }
  } else if (event.type === 'request/context') {
    const model = event.data && event.data.model
    if (typeof model === 'string' && model !== next.model) {
      next = { ...next, model }
    }
  }
  if (event.type === 'llm/retry-started') {
    if (next.last && event.data && next.last.turn === event.data.turn && next.last.step === event.data.step) {
      return { ...next, last: null }
    }
    return next
  }
  if (event.type !== 'assistant/message' && event.type !== 'assistant/attempt') {
    return next
  }
  if (event.seq < next.inherited) {
    return next
  }
  const usage = usageOf(event)
  if (!usage) {
    return next
  }
  const { turn, step } = event.data
  const model = event.type === 'assistant/message' && event.data.message && event.data.message.source
    ? event.data.message.source.model
    : next.model
  const cost = priceOf(model, usage, event.time, prices)
  const day = dateKey(event.time)
  const previous = next.last && next.last.turn === turn && next.last.step === step ? next.last : null
  if (previous && previous.cost === cost && previous.day === day) {
    return next
  }

  let days = next.days
  let total = next.total
  let changed = false
  if (previous && previous.cost !== 0) {
    days = { ...days }
    const rest = (days[previous.day] || 0) - previous.cost
    if (Math.abs(rest) < 1e-12) {
      delete days[previous.day]
    } else {
      days[previous.day] = Math.max(0, rest)
    }
    total = Math.max(0, total - previous.cost)
    changed = true
  }
  if (cost !== 0) {
    if (!changed) {
      days = { ...days }
    }
    days[day] = (days[day] || 0) + cost
    total += cost
    changed = true
  }
  const view = changed ? { days, total } : next.view
  return {
    ...next,
    days: changed ? days : next.days,
    total: changed ? total : next.total,
    last: { turn, step, cost, day },
    view,
  }
}

function foldEvents(events, header, inheritedEventCount, day, prices) {
  let state = initialState(header, inheritedEventCount)
  for (const event of events) {
    state = applyEvent(state, event, prices)
  }
  return (state.days && state.days[day]) || 0
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

function mergePrices(raw) {
  const prices = {}
  for (const [name, price] of Object.entries(DEFAULT_PRICES)) {
    prices[name] = { ...price }
  }
  if (isObject(raw)) {
    for (const [name, price] of Object.entries(raw)) {
      if (isObject(price)) {
        prices[name] = {
          hit: num(price.hit),
          miss: num(price.miss),
          out: num(price.out),
        }
      }
    }
  }
  return prices
}

function balanceWallets(infos) {
  const wallets = []
  const bonus = []
  if (!Array.isArray(infos)) {
    return { wallets, bonus }
  }
  for (const info of infos) {
    if (!isObject(info)) {
      continue
    }
    const currency = info.currency === 'CNY' ? 'CNY' : info.currency === 'USD' ? 'USD' : null
    if (!currency) {
      continue
    }
    const total = Number(info.total_balance)
    const granted = Number(info.granted_balance)
    const topped = Number(info.topped_up_balance)
    const main = Number.isFinite(topped)
      ? topped
      : Number.isFinite(total)
        ? total - (Number.isFinite(granted) ? granted : 0)
        : 0
    if (main !== 0) {
      wallets.push({ currency, balance: String(main) })
    }
    if (Number.isFinite(granted) && granted !== 0) {
      bonus.push({ currency, balance: String(granted) })
    }
  }
  return { wallets, bonus }
}

export async function apply(ctx, config = {}) {
  const prices = mergePrices(config && config.prices)
  const definition = {
    key: KEY,
    stateVersion: 1,
    stateSchema,
    init: (header, inheritedEventCount) => initialState(header, inheritedEventCount),
    apply: (state, event) => applyEvent(state, event, prices),
    wire: {
      viewSchema,
      view: (state) => state.view,
    },
  }
  const handle = await ctx.sessionProjections.register(definition)

  let day = dateKey(Date.now())
  const costs = new Map()
  let ready = false
  let scanning = false
  let restartRequested = false

  async function rebuild() {
    if (scanning) {
      restartRequested = true
      return
    }
    scanning = true
    const myDay = day
    const map = new Map()
    try {
      const query = ctx.get('sessionQuery')
      const store = ctx.get('sessions')
      let records = []
      if (query && typeof query.listSessions === 'function') {
        try {
          records = await query.listSessions()
        } catch {
          records = []
        }
      }
      for (const record of records) {
        if (myDay !== day) {
          return
        }
        const id = String(record.header.id)
        const live = store && typeof store.get === 'function' ? store.get(record.header.id) : undefined
        if (live) {
          try {
            const state = handle.stateOf(live)
            map.set(id, (state.days && state.days[myDay]) || 0)
          } catch {
            // The unit stops on a malformed event; this session simply contributes 0.
          }
        } else if (query && typeof query.readSession === 'function') {
          try {
            const snapshot = await query.readSession(record.header.id)
            map.set(id, foldEvents(snapshot.events, snapshot.session, snapshot.inheritedEventCount, myDay, prices))
          } catch {
            // Unreadable session logs are skipped.
          }
        }
      }
      if (store && typeof store.list === 'function') {
        for (const session of store.list()) {
          if (myDay !== day) {
            return
          }
          try {
            const state = handle.stateOf(session)
            map.set(String(session.id), (state.days && state.days[myDay]) || 0)
          } catch {
            // Ignore the stopped unit for this session.
          }
        }
      }
      if (myDay !== day) {
        return
      }
      costs.clear()
      for (const [id, value] of map) {
        costs.set(id, value)
      }
      ready = true
    } finally {
      scanning = false
      if (restartRequested || dateKey(Date.now()) !== day) {
        restartRequested = false
        void rebuild()
      }
    }
  }

  function ensureDay() {
    const nextDay = dateKey(Date.now())
    if (nextDay !== day) {
      day = nextDay
      costs.clear()
      ready = false
      void rebuild()
    }
  }

  ctx.on('session/event', (session, event) => {
    if (!session || !event) {
      return
    }
    ensureDay()
    if (event.type !== 'assistant/message'
      && event.type !== 'assistant/attempt'
      && event.type !== 'llm/retry-started'
      && event.type !== 'request/header'
      && event.type !== 'request/context') {
      return
    }
    try {
      const state = handle.stateOf(session)
      costs.set(String(session.id), (state.days && state.days[day]) || 0)
    } catch {
      // Ignore a stopped unit.
    }
  })

  async function readBalance(request) {
    const url = new URL(request.url ?? '/', 'http://dsh.invalid')
    const auth = ctx.get('deepseekAuth')
    const account = ctx.get('deepseekAccount')
    const provider = ctx.get('agentDefaultModel')?.currentSelection?.().provider
    const kind = auth && typeof auth.routeKind === 'function' ? auth.routeKind(provider) : undefined
    const order = kind === 'account' ? ['account', 'api-key'] : ['api-key', 'account']
    const failed = () => json({ ok: false, error: 'balance unavailable' }, 502)
    for (const source of order) {
      if (source === 'account') {
        if (!account || typeof account.getBalance !== 'function') {
          continue
        }
        try {
          const result = await account.getBalance({
            version: url.searchParams.get('version') || '0.0.0',
            locale: url.searchParams.get('locale') || 'en',
            timezoneOffsetSeconds: Number(url.searchParams.get('tz')) || 0,
          })
          if (result === null) {
            continue
          }
          if (result && result.status === 'ready') {
            return json({
              ok: true,
              source: 'account',
              wallets: Array.isArray(result.value) ? result.value : [],
              bonus: Array.isArray(result.bonusWallets) ? result.bonusWallets : [],
            })
          }
          return failed()
        } catch {
          return failed()
        }
      }
      if (!auth || typeof auth.authorize !== 'function') {
        continue
      }
      try {
        const authorization = await auth.authorize({
          consumer: 'dsh-api-cost',
          accepts: ['api-key'],
          billing: 'api-key',
          destination: { path: '/user/balance' },
        }, AbortSignal.timeout(20000))
        if (!authorization) {
          continue
        }
        const response = await fetch(authorization.endpoint, {
          method: 'GET',
          headers: { ...authorization.headers, accept: 'application/json' },
          redirect: 'error',
          signal: AbortSignal.timeout(20000),
        })
        if (!response.ok) {
          return failed()
        }
        const data = await response.json()
        const balances = balanceWallets(data && data.balance_infos)
        return json({ ok: true, source: 'api-key', wallets: balances.wallets, bonus: balances.bonus })
      } catch {
        return failed()
      }
    }
    return failed()
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-api-cost/today',
    auth: 'required',
    resource(request) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ ok: false, error: 'method not allowed' }, 405)
      }
      ensureDay()
      if (!ready && !scanning) {
        void rebuild()
      }
      let totalUsd = 0
      for (const value of costs.values()) {
        totalUsd += value
      }
      return json({ ok: true, ready, day, totalUsd })
    },
  }))

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-api-cost/balance',
    auth: 'required',
    resource(request) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return json({ ok: false, error: 'method not allowed' }, 405)
      }
      return readBalance(request)
    },
  }))

  void rebuild()
}
