import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'

const Settings = () => {
  const [settings, setSettings] = useState({
    isOpen: true,
    autoCloseOnOverload: false,
    holidayDates: '',
    unavailableSlots: ''
  })

  useEffect(() => {
    http.get(SERVICE_ROUTES.settings)
      .then((res) => setSettings((p) => ({ ...p, ...(res.data?.data || res.data || {}) })))
      .catch(() => {})
  }, [])

  const save = async (e) => {
    e.preventDefault()
    try {
      await http.put(SERVICE_ROUTES.settings, settings)
      toast.success('Settings saved')
    } catch {
      toast.error('Unable to save settings')
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Operational Settings</h2>
        <p>Manual open/close controls, overload handling and holiday scheduling.</p>
      </div>
      <form className='form-card' onSubmit={save}>
        <label className='checkbox-row'>
          <input type='checkbox' checked={settings.isOpen} onChange={(e) => setSettings((p) => ({ ...p, isOpen: e.target.checked }))} />
          Restaurant Open
        </label>
        <label className='checkbox-row'>
          <input type='checkbox' checked={settings.autoCloseOnOverload} onChange={(e) => setSettings((p) => ({ ...p, autoCloseOnOverload: e.target.checked }))} />
          Auto close on overload
        </label>
        <input value={settings.holidayDates} onChange={(e) => setSettings((p) => ({ ...p, holidayDates: e.target.value }))} />
        <input value={settings.unavailableSlots} onChange={(e) => setSettings((p) => ({ ...p, unavailableSlots: e.target.value }))} />
        <button type='submit'>Save Settings</button>
      </form>
    </section>
  )
}

export default Settings
