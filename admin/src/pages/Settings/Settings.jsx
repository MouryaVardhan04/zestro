import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'
import './Settings.css'

const STORAGE_KEY = 'admin_platform_settings'

const defaultSettings = {
  platformName: 'Food Delivery Platform',
  supportEmail: 'support@food.app',
  supportPhone: '+91 90000 00000',
  commissionRate: 18,
  deliveryChargeBase: 25,
  deliveryFeePerKm: 6,
  minOrderValue: 99,
  freeDeliveryAbove: 399,
  taxRate: 5,
  maxOrdersPerDeliveryPartner: 4,
  orderAutoCancelMinutes: 25,
  featureLiveTracking: true,
  featureWallet: true,
  featureSurgePricing: true,
  featureGeoFencing: false,
  featureFraudDetection: true,
  autoAssignOrders: true,
  requireOtpAtDelivery: true,
  maintenanceMode: false
}

const Settings = () => {
  const [settings, setSettings] = useState(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [lastSavedAt, setLastSavedAt] = useState('')
  const [simOrderValue, setSimOrderValue] = useState(249)
  const importRef = useRef(null)

  const update = (key, value) => setSettings((prev) => ({ ...prev, [key]: value }))

  useEffect(() => {
    const previousSavedAt = localStorage.getItem(`${STORAGE_KEY}_savedAt`)
    if (previousSavedAt) setLastSavedAt(previousSavedAt)

    const localCached = localStorage.getItem(STORAGE_KEY)
    if (localCached) {
      try {
        setSettings((prev) => ({ ...prev, ...JSON.parse(localCached) }))
      } catch {
        // ignore malformed local cache
      }
    }

    http.get(SERVICE_ROUTES.settings)
      .then((res) => {
        const incoming = res.data?.data || res.data || {}
        setSettings((prev) => ({ ...prev, ...incoming }))
      })
      .catch(() => {
        toast.info('Using local settings (server settings endpoint unavailable)')
      })
      .finally(() => setLoading(false))
  }, [])

  const validate = () => {
    if (!String(settings.platformName || '').trim()) {
      toast.error('Platform name is required')
      return false
    }
    if (!String(settings.supportEmail || '').includes('@')) {
      toast.error('Support email is invalid')
      return false
    }
    if (!Number.isFinite(settings.commissionRate) || settings.commissionRate < 0 || settings.commissionRate > 100) {
      toast.error('Commission rate must be between 0 and 100')
      return false
    }
    if (!Number.isFinite(settings.deliveryChargeBase) || settings.deliveryChargeBase < 0 || settings.deliveryChargeBase > 1000) {
      toast.error('Base delivery charge must be between 0 and 1000')
      return false
    }
    if (!Number.isFinite(settings.deliveryFeePerKm) || settings.deliveryFeePerKm < 0 || settings.deliveryFeePerKm > 100) {
      toast.error('Delivery fee per KM must be between 0 and 100')
      return false
    }
    if (!Number.isFinite(settings.taxRate) || settings.taxRate < 0 || settings.taxRate > 100) {
      toast.error('Tax rate must be between 0 and 100')
      return false
    }
    if (!Number.isFinite(settings.minOrderValue) || settings.minOrderValue < 0) {
      toast.error('Minimum order value must be valid')
      return false
    }
    if (!Number.isFinite(settings.freeDeliveryAbove) || settings.freeDeliveryAbove < 0) {
      toast.error('Free delivery threshold must be valid')
      return false
    }
    return true
  }

  const persistLocal = (nextSettings) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings))
    const stamp = new Date().toLocaleString()
    localStorage.setItem(`${STORAGE_KEY}_savedAt`, stamp)
    setLastSavedAt(stamp)
  }

  const save = async (e) => {
    e.preventDefault()
    if (!validate()) return

    try {
      setSaving(true)
      await http.put(SERVICE_ROUTES.settings, settings)
      persistLocal(settings)
      toast.success('Platform settings updated')
    } catch {
      persistLocal(settings)
      toast.warning('Saved locally (server settings endpoint unavailable)')
    } finally {
      setSaving(false)
    }
  }

  const applyPreset = (preset) => {
    if (preset === 'GROWTH') {
      setSettings((prev) => ({ ...prev, commissionRate: 12, deliveryChargeBase: 19 }))
      return
    }
    if (preset === 'BALANCED') {
      setSettings((prev) => ({ ...prev, commissionRate: 18, deliveryChargeBase: 25 }))
      return
    }
    setSettings((prev) => ({ ...prev, commissionRate: 24, deliveryChargeBase: 35 }))
  }

  const resetDefaults = () => {
    setSettings(defaultSettings)
  }

  const exportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const href = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = `platform-settings-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(href)
  }

  const importBackup = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const imported = parsed?.settings || parsed
      setSettings((prev) => ({ ...prev, ...imported }))
      toast.success('Settings imported. Click save to persist.')
    } catch {
      toast.error('Invalid backup file')
    } finally {
      event.target.value = ''
    }
  }

  const simulatePricing = useMemo(() => {
    const orderValue = Number(simOrderValue || 0)
    const commission = (orderValue * Number(settings.commissionRate || 0)) / 100
    const tax = (orderValue * Number(settings.taxRate || 0)) / 100
    const delivery = orderValue >= Number(settings.freeDeliveryAbove || 0)
      ? 0
      : Number(settings.deliveryChargeBase || 0)

    return {
      orderValue,
      commission,
      tax,
      delivery,
      payable: orderValue + tax + delivery
    }
  }, [simOrderValue, settings])

  return (
    <section className='module-page settings-page'>
      <div className='module-header'>
        <h2>System Configuration</h2>
        <p>Advanced controls for commercial rules, operations, security and feature flags.</p>
        {!!lastSavedAt && <p>Last saved: {lastSavedAt}</p>}
      </div>
      <form className='form-card settings-form' onSubmit={save}>
        {loading && <p className='empty-state'>Loading settings...</p>}

        {settings.maintenanceMode && (
          <div className='settings-banner warning'>Maintenance mode is enabled. End users may be blocked.</div>
        )}
        <div className='settings-layout'>
          <div className='settings-main'>
            <div className='settings-section'>
              <h3 className='settings-subtitle'>Business Settings</h3>
              <div className='settings-grid'>
                <div>
                  <label>Platform Name</label>
                  <input value={settings.platformName} onChange={(e) => update('platformName', e.target.value)} />
                </div>
                <div>
                  <label>Support Email</label>
                  <input type='email' value={settings.supportEmail} onChange={(e) => update('supportEmail', e.target.value)} />
                </div>
                <div>
                  <label>Support Phone</label>
                  <input value={settings.supportPhone} onChange={(e) => update('supportPhone', e.target.value)} />
                </div>
                <div>
                  <label>Commission Rate (%)</label>
                  <input type='number' min='0' max='100' value={settings.commissionRate} onChange={(e) => update('commissionRate', Number(e.target.value))} />
                </div>
                <div>
                  <label>Base Delivery Charge (₹)</label>
                  <input type='number' min='0' max='1000' value={settings.deliveryChargeBase} onChange={(e) => update('deliveryChargeBase', Number(e.target.value))} />
                </div>
                <div>
                  <label>Delivery Fee per KM (₹)</label>
                  <input type='number' min='0' max='100' value={settings.deliveryFeePerKm} onChange={(e) => update('deliveryFeePerKm', Number(e.target.value))} />
                </div>
                <div>
                  <label>Minimum Order Value (₹)</label>
                  <input type='number' min='0' value={settings.minOrderValue} onChange={(e) => update('minOrderValue', Number(e.target.value))} />
                </div>
                <div>
                  <label>Free Delivery Above (₹)</label>
                  <input type='number' min='0' value={settings.freeDeliveryAbove} onChange={(e) => update('freeDeliveryAbove', Number(e.target.value))} />
                </div>
                <div>
                  <label>Tax Rate (%)</label>
                  <input type='number' min='0' max='100' value={settings.taxRate} onChange={(e) => update('taxRate', Number(e.target.value))} />
                </div>
              </div>
            </div>

            <div className='settings-section'>
              <h3 className='settings-subtitle'>Operations & Security</h3>
              <div className='settings-grid settings-grid-compact'>
                <div>
                  <label>Max Orders per Delivery Partner</label>
                  <input type='number' min='1' max='20' value={settings.maxOrdersPerDeliveryPartner} onChange={(e) => update('maxOrdersPerDeliveryPartner', Number(e.target.value))} />
                </div>
                <div>
                  <label>Auto-cancel Unaccepted Orders (min)</label>
                  <input type='number' min='5' max='180' value={settings.orderAutoCancelMinutes} onChange={(e) => update('orderAutoCancelMinutes', Number(e.target.value))} />
                </div>
              </div>

              <div className='settings-toggle-list'>
                <label className='settings-toggle-item'>
                  <div>
                    <strong>Auto-assign Orders</strong>
                    <small>Automatically assign orders to available delivery partners.</small>
                  </div>
                  <input type='checkbox' checked={settings.autoAssignOrders} onChange={(e) => update('autoAssignOrders', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Delivery OTP Verification</strong>
                    <small>Require OTP from customer before delivery completion.</small>
                  </div>
                  <input type='checkbox' checked={settings.requireOtpAtDelivery} onChange={(e) => update('requireOtpAtDelivery', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Maintenance Mode</strong>
                    <small>Temporarily restrict app usage for updates and maintenance.</small>
                  </div>
                  <input type='checkbox' checked={settings.maintenanceMode} onChange={(e) => update('maintenanceMode', e.target.checked)} />
                </label>
              </div>
            </div>

            <div className='settings-section'>
              <h3 className='settings-subtitle'>Feature Flags</h3>
              <div className='settings-toggle-list'>
                <label className='settings-toggle-item'>
                  <div>
                    <strong>Live Tracking</strong>
                    <small>Show real-time order location updates to customers.</small>
                  </div>
                  <input type='checkbox' checked={settings.featureLiveTracking} onChange={(e) => update('featureLiveTracking', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Wallet Payments</strong>
                    <small>Enable platform wallet for order payment and refunds.</small>
                  </div>
                  <input type='checkbox' checked={settings.featureWallet} onChange={(e) => update('featureWallet', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Surge Pricing</strong>
                    <small>Allow dynamic delivery pricing during peak demand periods.</small>
                  </div>
                  <input type='checkbox' checked={settings.featureSurgePricing} onChange={(e) => update('featureSurgePricing', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Geo-fencing</strong>
                    <small>Restrict ordering and delivery flow to configured geofenced zones.</small>
                  </div>
                  <input type='checkbox' checked={settings.featureGeoFencing} onChange={(e) => update('featureGeoFencing', e.target.checked)} />
                </label>

                <label className='settings-toggle-item'>
                  <div>
                    <strong>Fraud Detection</strong>
                    <small>Run anti-fraud checks for suspicious order and payment patterns.</small>
                  </div>
                  <input type='checkbox' checked={settings.featureFraudDetection} onChange={(e) => update('featureFraudDetection', e.target.checked)} />
                </label>
              </div>
            </div>
          </div>

          <aside className='settings-side'>
            <div className='settings-section'>
              <h3 className='settings-subtitle'>Quick Tools</h3>
              <div className='row-actions settings-actions'>
                <button type='button' className='table-action' onClick={() => applyPreset('GROWTH')}>Growth</button>
                <button type='button' className='table-action' onClick={() => applyPreset('BALANCED')}>Balanced</button>
                <button type='button' className='table-action' onClick={() => applyPreset('PREMIUM')}>Premium</button>
                <button type='button' className='table-action danger' onClick={resetDefaults}>Reset</button>
                <button type='button' className='table-action' onClick={exportBackup}>Export Backup</button>
                <button type='button' className='table-action' onClick={() => importRef.current?.click()}>Import Backup</button>
                <input ref={importRef} type='file' accept='application/json' onChange={importBackup} hidden />
              </div>
            </div>

            <div className='settings-section'>
              <h3 className='settings-subtitle'>Pricing Simulator</h3>
              <div className='settings-grid settings-grid-single'>
                <div>
                  <label>Order Value (₹)</label>
                  <input type='number' min='0' value={simOrderValue} onChange={(e) => setSimOrderValue(Number(e.target.value))} />
                </div>
                <div className='settings-preview-card'>
                  <strong>Commission:</strong> ₹{simulatePricing.commission.toFixed(2)}
                </div>
                <div className='settings-preview-card'>
                  <strong>Tax:</strong> ₹{simulatePricing.tax.toFixed(2)}
                </div>
                <div className='settings-preview-card'>
                  <strong>Delivery:</strong> ₹{simulatePricing.delivery.toFixed(2)}
                </div>
                <div className='settings-preview-card'>
                  <strong>Total Payable:</strong> ₹{simulatePricing.payable.toFixed(2)}
                </div>
              </div>
            </div>

            <div className='settings-section'>
              <h3 className='settings-subtitle'>Actions</h3>
              <div className='row-actions settings-actions'>
                <button type='button' className='table-action' onClick={() => toast.success('Test notification sent (simulation)')}>Send Test Notification</button>
                <button type='submit' disabled={saving}>{saving ? 'Saving...' : 'Save Settings'}</button>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </section>
  )
}

export default Settings
