window.__ModuleLoader__.load({
  id: '@local/dsh-api-cost',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useState } = React

    const PROJECTION_KEY = 'apiCost'
    const SETTINGS_KEY = 'dsh-api-cost:prefs'
    const LOCALE_NS = 'apiCost'

    const TEXT = {
      en: {
        label: 'API cost and balance',
        peak: 'Peak hours now',
        offPeak: 'Off-peak now',
        balance: 'Balance',
        today: 'Today',
        sessionSpent: 'Session spent',
        settings: 'Display settings',
        currency: 'Currency',
        usd: 'Dollars',
        rub: 'Rubles',
        rate: 'Rate, ₽ per $1',
        yuanRate: 'Rate, ₽ per ¥1',
        rateInvalid: 'Enter a positive rate',
        peakHint: 'Peak: weekdays 04:00–07:00 and 09:00–13:00 MSK. Off-peak is half price.',
        balanceFailed: 'Balance unavailable',
      },
      ru: {
        label: 'Расход и баланс API',
        peak: 'Сейчас час пик',
        offPeak: 'Сейчас не пик',
        balance: 'Баланс',
        today: 'Сегодня',
        sessionSpent: 'За сессию',
        settings: 'Настройки показа',
        currency: 'Валюта',
        usd: 'Доллары',
        rub: 'Рубли',
        rate: 'Курс, ₽ за $1',
        yuanRate: 'Курс, ₽ за ¥1',
        rateInvalid: 'Введите положительный курс',
        peakHint: 'Пик: будни 04:00–07:00 и 09:00–13:00 МСК. Вне пика цена вдвое ниже.',
        balanceFailed: 'Баланс недоступен',
      },
      zh: {
        label: 'API cost and balance',
        peak: 'Peak hours now',
        offPeak: 'Off-peak now',
        balance: 'Balance',
        today: 'Today',
        sessionSpent: 'Session spent',
        settings: 'Display settings',
        currency: 'Currency',
        usd: 'Dollars',
        rub: 'Rubles',
        rate: 'Rate, ₽ per $1',
        yuanRate: 'Rate, ₽ per ¥1',
        rateInvalid: 'Enter a positive rate',
        peakHint: 'Peak: weekdays 04:00–07:00 and 09:00–13:00 MSK. Off-peak is half price.',
        balanceFailed: 'Balance unavailable',
      },
    }

    const CSS = [
      '.dcost-card{display:flex;flex-direction:column;gap:4px;width:100%;padding:8px 12px 6px;box-sizing:border-box;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dcost-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}',
      '.dcost-peak{display:inline-flex;align-items:center;gap:6px;min-width:0;color:var(--dsw-alias-label-primary);font-size:11px;line-height:16px;white-space:nowrap}',
      '.dcost-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-state-idle-primary)}',
      '.dcost-peak.is-peak .dcost-dot{background:var(--dsw-alias-state-warn-primary)}',
      '.dcost-peak.is-off .dcost-dot{background:var(--dsw-alias-state-success-primary)}',
      '.dcost-gear{display:inline-flex;flex:none;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}',
      '.dcost-gear:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
      '.dcost-gear:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dcost-line .dcost-label{color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap}',
      '.dcost-value{overflow:hidden;color:var(--dsw-alias-label-primary);font-size:12px;font-variant-numeric:tabular-nums;text-overflow:ellipsis;white-space:nowrap}',
      '.dcost-prefs{display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}',
      '.dcost-prefslabel{color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}',
      '.dcost-seg{display:flex;gap:4px}',
      '.dcost-seg button{flex:1;min-width:0;height:26px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer}',
      '.dcost-seg button[aria-pressed="true"]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}',
      '.dcost-seg button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dcost-rate{display:flex;align-items:center;justify-content:space-between;gap:6px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}',
      '.dcost-rate input{width:64px;height:24px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;outline:none}',
      '.dcost-rate input:focus{border-color:var(--dsw-alias-brand-primary)}',
      '.dcost-rateerr{color:var(--dsw-alias-state-error-primary);font-size:10px;line-height:14px}',
      '.dcost-rail{display:flex;flex-direction:column;align-items:center;gap:4px;width:100%;padding:6px 0;box-sizing:border-box;color:var(--dsw-alias-label-secondary);font-size:10px;line-height:14px}',
      '.dcost-rail .dcost-num{max-width:48px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dcost-hover{display:flex;align-items:baseline;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:nowrap}',
      '.dcost-hover b{color:var(--dsw-alias-label-primary);font-weight:500;font-variant-numeric:tabular-nums}',
    ].join('')

    function readPrefs() {
      try {
        const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null')
        if (raw && (raw.currency === 'USD' || raw.currency === 'RUB')) {
          const rate = Number(raw.rate)
          const yuanRate = Number(raw.yuanRate)
          return {
            currency: raw.currency,
            rate: Number.isFinite(rate) && rate > 0 ? rate : 100,
            yuanRate: Number.isFinite(yuanRate) && yuanRate > 0 ? yuanRate : 13,
          }
        }
      } catch {
        // localStorage may be unavailable.
      }
      return { currency: 'USD', rate: 100, yuanRate: 13 }
    }

    let prefs = readPrefs()
    const prefListeners = new Set()

    function savePrefs(next) {
      prefs = next
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next))
      } catch {
        // Keep the in-memory value when storage is unavailable.
      }
      for (const listener of prefListeners) {
        listener()
      }
    }

    function usePrefs() {
      const [, force] = useState(0)
      useEffect(() => {
        const listener = () => force((value) => value + 1)
        prefListeners.add(listener)
        return () => {
          prefListeners.delete(listener)
        }
      }, [])
      return prefs
    }

    function useLocale(ctx) {
      const [, force] = useState(0)
      useEffect(() => ctx.locale.subscribe(() => force((value) => value + 1)), [ctx])
    }

    function pad(value) {
      return String(value).padStart(2, '0')
    }

    function dateKey(ms) {
      const date = new Date(ms)
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    function isPeak(ms) {
      const date = new Date(ms)
      const weekday = date.getUTCDay() >= 1 && date.getUTCDay() <= 5
      const hour = date.getUTCHours()
      return weekday && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10))
    }

    function amountText(value) {
      const abs = Math.abs(value)
      const digits = abs > 0 && abs < 0.01 ? 4 : 2
      try {
        return value.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })
      } catch {
        return value.toFixed(digits)
      }
    }

    function money(usd, currentPrefs) {
      if (usd === null || usd === undefined || !Number.isFinite(usd)) {
        return '—'
      }
      if (currentPrefs.currency === 'RUB') {
        return '₽' + amountText(usd * currentPrefs.rate)
      }
      return '$' + amountText(usd)
    }

    function walletText(wallets, currentPrefs) {
      let total = 0
      let found = false
      for (const wallet of wallets || []) {
        const isYuan = wallet && wallet.currency === 'CNY'
        const value = Number(wallet && wallet.balance)
        if (!Number.isFinite(value) || value === 0) {
          continue
        }
        found = true
        const rub = isYuan ? value * currentPrefs.yuanRate : value * currentPrefs.rate
        total += currentPrefs.currency === 'RUB' ? rub : rub / currentPrefs.rate
      }
      return found ? (currentPrefs.currency === 'RUB' ? '₽' : '$') + amountText(total) : ''
    }

    function sessionProjection(state, sessionId) {
      const direct = state.projectionsBySession && state.projectionsBySession[sessionId]
      const value = direct && direct.values && direct.values[PROJECTION_KEY]
      if (value) {
        return value
      }
      const row = state.byId && state.byId[sessionId]
      return row && row.projectionValues ? row.projectionValues[PROJECTION_KEY] : undefined
    }

    function todayFromSessions(state, day) {
      let total = 0
      const ids = Array.isArray(state.ids) ? state.ids : []
      for (const id of ids) {
        const value = sessionProjection(state, id)
        if (value && value.days && typeof value.days[day] === 'number') {
          total += value.days[day]
        }
      }
      return total
    }

    function clientMeta(ctx) {
      try {
        const ui = ctx.get && ctx.get('accountUi')
        if (ui && typeof ui.clientMetadata === 'function') {
          return ui.clientMetadata(ctx.locale.getSnapshot().active)
        }
      } catch {
        // Fall through to the local metadata.
      }
      return {
        version: '0.3.0-rc.2',
        locale: ctx.locale.getSnapshot().active,
        timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      }
    }

    function GearIcon() {
      return h('svg', { width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 8, cy: 8, r: 2.2 }),
        h('path', { d: 'M8 1.8v1.4M8 12.8v1.4M1.8 8h1.4M12.8 8h1.4M3.6 3.6l1 1M11.4 11.4l1 1M12.4 3.6l-1 1M4.6 11.4l-1 1' }))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.account'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(LOCALE_NS, 'en', TEXT.en), 'api-cost locale en')
        ctx.effect(() => ctx.locale.register(LOCALE_NS, 'ru', TEXT.ru), 'api-cost locale ru')
        ctx.effect(() => ctx.locale.register(LOCALE_NS, 'zh', TEXT.zh), 'api-cost locale zh')
        const t = ctx.locale.bind(LOCALE_NS)

        function FooterWidget(props) {
          const { wide, useSessions } = props
          useLocale(ctx)
          const currentPrefs = usePrefs()
          const [now, setNow] = useState(() => Date.now())
          const [today, setToday] = useState(null)
          const [balance, setBalance] = useState(null)
          const [balanceFailed, setBalanceFailed] = useState(false)
          const [open, setOpen] = useState(false)
          const [rateText, setRateText] = useState(String(prefs.rate))
          const [yuanRateText, setYuanRateText] = useState(String(prefs.yuanRate))

          const sessions = useSessions((state) => state)
          const day = dateKey(now)
          const clientToday = useMemo(() => todayFromSessions(sessions, day), [sessions, day])

          useEffect(() => {
            const timer = setInterval(() => setNow(Date.now()), 30000)
            return () => clearInterval(timer)
          }, [])

          useEffect(() => {
            let alive = true
            const load = async () => {
              try {
                const response = await fetch('/dsh-api-cost/today', {
                  credentials: 'same-origin',
                  headers: { accept: 'application/json' },
                })
                const data = await response.json().catch(() => null)
                if (alive && response.ok && data && data.ok) {
                  setToday(data)
                }
              } catch {
                // Keep the last known value.
              }
            }
            void load()
            const timer = setInterval(load, 20000)
            return () => {
              alive = false
              clearInterval(timer)
            }
          }, [])

          useEffect(() => {
            let alive = true
            const load = async () => {
              try {
                const meta = clientMeta(ctx)
                const query = new URLSearchParams({
                  version: meta.version,
                  locale: meta.locale,
                  tz: String(meta.timezoneOffsetSeconds),
                })
                const response = await fetch('/dsh-api-cost/balance?' + query.toString(), {
                  credentials: 'same-origin',
                  headers: { accept: 'application/json' },
                })
                const data = await response.json().catch(() => null)
                if (!alive) {
                  return
                }
                if (response.ok && data && data.ok) {
                  setBalance({
                    wallets: Array.isArray(data.wallets) ? data.wallets : [],
                    bonus: Array.isArray(data.bonus) ? data.bonus : [],
                  })
                  setBalanceFailed(false)
                } else {
                  setBalanceFailed(true)
                }
              } catch {
                if (alive) {
                  setBalanceFailed(true)
                }
              }
            }
            void load()
            const timer = setInterval(load, 60000)
            return () => {
              alive = false
              clearInterval(timer)
            }
          }, [])

          const peak = isPeak(now)
          const todayValue = today && today.ready && typeof today.totalUsd === 'number'
            ? today.totalUsd
            : clientToday
          const todayText = todayValue !== null && Number.isFinite(todayValue) ? money(todayValue, currentPrefs) : '…'

          let balanceText = '—'
          if (balance) {
            const main = walletText(balance.wallets, currentPrefs)
            const bonus = walletText(balance.bonus, currentPrefs)
            if (main && bonus) {
              balanceText = main + ' + ' + bonus
            } else if (main) {
              balanceText = main
            } else if (bonus) {
              balanceText = bonus
            } else {
              balanceText = money(0, currentPrefs)
            }
          } else if (balanceFailed) {
            balanceText = t('balanceFailed')
          }

          const peakTitle = t('peakHint')
          if (!wide) {
            return h('div', { className: 'dcost-rail', title: `${peak ? t('peak') : t('offPeak')}. ${peakTitle}` },
              h('span', { className: `dcost-dot` , 'aria-hidden': true, style: { background: peak ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-state-success-primary)' } }),
              h('span', { className: 'dcost-num' }, todayText),
              h('style', null, CSS))
          }

          const saveRate = (text) => {
            setRateText(text)
            const normalized = text.replace(',', '.')
            const rate = Number(normalized)
            if (Number.isFinite(rate) && rate > 0) {
              savePrefs({ ...prefs, currency: 'RUB', rate })
            }
          }

          const saveYuanRate = (text) => {
            setYuanRateText(text)
            const normalized = text.replace(',', '.')
            const rate = Number(normalized)
            if (Number.isFinite(rate) && rate > 0) {
              savePrefs({ ...prefs, currency: 'RUB', yuanRate: rate })
            }
          }

          const rateInvalid = (() => {
            const rate = Number(rateText.replace(',', '.'))
            return !(Number.isFinite(rate) && rate > 0)
          })()

          const yuanRateInvalid = (() => {
            const rate = Number(yuanRateText.replace(',', '.'))
            return !(Number.isFinite(rate) && rate > 0)
          })()

          return h('div', { className: 'dcost-card' },
            h('div', { className: 'dcost-row' },
              h('span', { className: `dcost-peak ${peak ? 'is-peak' : 'is-off'}`, title: peakTitle },
                h('span', { className: 'dcost-dot', 'aria-hidden': true }),
                peak ? t('peak') : t('offPeak')),
              h('button', {
                type: 'button',
                className: 'dcost-gear',
                title: t('settings'),
                'aria-label': t('settings'),
                'aria-expanded': String(open),
                onClick: () => setOpen((value) => !value),
              }, h(GearIcon))),
            h('div', { className: 'dcost-row dcost-line', title: balanceText },
              h('span', { className: 'dcost-label' }, t('balance')),
              h('span', { className: 'dcost-value' }, balanceText)),
            h('div', { className: 'dcost-row dcost-line', title: todayText },
              h('span', { className: 'dcost-label' }, t('today')),
              h('span', { className: 'dcost-value' }, todayText)),
            open
              ? h('div', { className: 'dcost-prefs' },
                  h('div', { className: 'dcost-prefslabel' }, t('currency')),
                  h('div', { className: 'dcost-seg' },
                    h('button', {
                      type: 'button',
                      'aria-pressed': String(currentPrefs.currency === 'USD'),
                      onClick: () => savePrefs({ ...prefs, currency: 'USD' }),
                    }, t('usd')),
                    h('button', {
                      type: 'button',
                      'aria-pressed': String(currentPrefs.currency === 'RUB'),
                      onClick: () => savePrefs({ ...prefs, currency: 'RUB' }),
                    }, t('rub'))),
                  currentPrefs.currency === 'RUB'
                    ? h('div', { className: 'dcost-rate' },
                        h('span', null, t('rate')),
                        h('input', {
                          type: 'text',
                          inputMode: 'decimal',
                          value: rateText,
                          'aria-label': t('rate'),
                          onChange: (event) => saveRate(event.target.value),
                        }))
                    : null,
                  currentPrefs.currency === 'RUB'
                    ? h('div', { className: 'dcost-rate' },
                        h('span', null, t('yuanRate')),
                        h('input', {
                          type: 'text',
                          inputMode: 'decimal',
                          value: yuanRateText,
                          'aria-label': t('yuanRate'),
                          onChange: (event) => saveYuanRate(event.target.value),
                        }))
                    : null,
                  currentPrefs.currency === 'RUB' && rateInvalid
                    ? h('div', { className: 'dcost-rateerr' }, t('rateInvalid'))
                    : null,
                  currentPrefs.currency === 'RUB' && yuanRateInvalid
                    ? h('div', { className: 'dcost-rateerr' }, t('rateInvalid'))
                    : null)
              : null,
            h('style', null, CSS))
        }

        function SessionCost(props) {
          useLocale(ctx)
          const currentPrefs = usePrefs()
          const total = props.useSessions((state) => {
            const value = sessionProjection(state, props.sessionId)
            return value && typeof value.total === 'number' ? value.total : null
          })
          return h('div', { className: 'dcost-hover' },
            h('span', null, t('sessionSpent') + ':'),
            h('b', null, total === null ? '—' : money(total, currentPrefs)),
            h('style', null, CSS))
        }

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'api-cost',
          order: 0,
          label: () => t('label'),
        }, FooterWidget))

        ctx.slots.inject('sidebar.session.row.hover', () => ctx.slots.register({
          name: 'sidebar.session.row.hover',
          id: 'api-cost',
          order: 20,
          label: () => t('sessionSpent'),
        }, SessionCost))
      },
    }
  },
})
