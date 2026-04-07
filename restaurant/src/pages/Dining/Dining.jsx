import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { http } from '../../services/http'
import { SERVICE_ROUTES } from '../../config/services'
import './Dining.css'

const getDateStringFromOffset = (offset = 0) => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

const MEAL_SECTION_ORDER = ['BREAKFAST', 'LUNCH', 'DINNER']

const DAY_OPTIONS = [
  { key: 'TODAY', label: 'Today', offset: 0 },
  { key: 'TOMORROW', label: 'Tomorrow', offset: 1 },
  { key: 'DAY_AFTER', label: 'Day After Tomorrow', offset: 2 },
  { key: 'CUSTOM', label: 'Custom Date', offset: null }
]

const defaultForm = {
  customerName: '',
  phone: '',
  tableNumber: '',
  tableType: '2_SEATER',
  bookingDate: getDateStringFromOffset(0),
  bookingDayOption: 'TODAY',
  mealSection: 'BREAKFAST',
  appointmentSlot: '',
  bookingTime: '',
  guests: 2,
  status: 'BOOKED',
  notes: ''
}

const statusOptions = ['BOOKED', 'CONFIRMED', 'SEATED', 'COMPLETED', 'CANCELLED']
const tableTypeOptions = ['2_SEATER', '4_SEATER', '6_SEATER', '8_SEATER', '8_PLUS']

const parseTimeToMinutes = (rawValue) => {
  const value = String(rawValue || '').trim().toUpperCase().replace(/\s+/g, '')
  if (!value) return null

  const match = value.match(/^(\d{1,2})(?::(\d{2}))?(AM|PM)?$/)
  if (!match) return null

  let hour = Number(match[1])
  const minute = Number(match[2] || '0')
  const ampm = match[3]

  if (Number.isNaN(hour) || Number.isNaN(minute) || minute < 0 || minute > 59) return null

  if (ampm) {
    if (hour < 1 || hour > 12) return null
    if (ampm === 'AM') hour = hour === 12 ? 0 : hour
    if (ampm === 'PM') hour = hour === 12 ? 12 : hour + 12
  } else if (hour > 23) {
    return null
  }

  return hour * 60 + minute
}

const formatMinutesTo12Hour = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const min = m % 60
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 || 12
  return `${String(h12).padStart(2, '0')}:${String(min).padStart(2, '0')} ${period}`
}

const formatMinutesTo24Hour = (minutes) => {
  const m = ((minutes % 1440) + 1440) % 1440
  const h24 = Math.floor(m / 60)
  const min = m % 60
  return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

const resolveMealSectionFromMinutes = (minutes) => {
  const hour = Math.floor((((minutes % 1440) + 1440) % 1440) / 60)
  if (hour < 12) return 'BREAKFAST'
  if (hour < 17) return 'LUNCH'
  return 'DINNER'
}

const buildSlotsByMeal = (openingTime, closingTime, stepMinutes = 30) => {
  const open = parseTimeToMinutes(openingTime)
  const closeRaw = parseTimeToMinutes(closingTime)
  if (open == null || closeRaw == null) {
    return { BREAKFAST: [], LUNCH: [], DINNER: [] }
  }

  let close = closeRaw
  if (close <= open) close += 1440

  const slots = { BREAKFAST: [], LUNCH: [], DINNER: [] }
  for (let cursor = open; cursor + stepMinutes <= close; cursor += stepMinutes) {
    const next = cursor + stepMinutes
    const section = resolveMealSectionFromMinutes(cursor)
    slots[section].push({
      label: `${formatMinutesTo12Hour(cursor)} - ${formatMinutesTo12Hour(next)}`,
      bookingTime: formatMinutesTo24Hour(cursor)
    })
  }
  return slots
}

const resolveTableTypeFromGuests = (guests) => {
  const n = Number(guests || 0)
  if (n <= 2) return '2_SEATER'
  if (n <= 4) return '4_SEATER'
  if (n <= 6) return '6_SEATER'
  if (n <= 8) return '8_SEATER'
  return '8_PLUS'
}

const resolveMealSectionFromSlot = (slot = '') => {
  const start = String(slot).split('-')[0]?.trim()
  const minutes = parseTimeToMinutes(start)
  if (minutes == null) return 'BREAKFAST'
  return resolveMealSectionFromMinutes(minutes)
}

const resolveDayOption = (bookingDate) => {
  if (!bookingDate) return 'TODAY'
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const selected = new Date(bookingDate)
  selected.setHours(0, 0, 0, 0)
  const diff = Math.round((selected - today) / (1000 * 60 * 60 * 24))
  if (diff === 0) return 'TODAY'
  if (diff === 1) return 'TOMORROW'
  if (diff === 2) return 'DAY_AFTER'
  return 'CUSTOM'
}

const Dining = () => {
  const [bookings, setBookings] = useState([])
  const [form, setForm] = useState(defaultForm)
  const [operatingWindow, setOperatingWindow] = useState({ openTime: '09:00', closeTime: '22:00' })
  const [isDiningAvailable, setIsDiningAvailable] = useState(true)
  const [editingId, setEditingId] = useState('')
  const [loading, setLoading] = useState(false)

  const slotsByMeal = useMemo(() => {
    return buildSlotsByMeal(operatingWindow.openTime, operatingWindow.closeTime)
  }, [operatingWindow.openTime, operatingWindow.closeTime])

  const currentMealSlots = useMemo(() => slotsByMeal[form.mealSection] || [], [slotsByMeal, form.mealSection])

  const fetchBookings = async () => {
    setLoading(true)
    try {
      const response = await http.get(`${SERVICE_ROUTES.dining}/list`)
      if (response.data?.success) {
        setBookings(response.data.data || [])
      } else {
        toast.error(response.data?.message || 'Could not load dining bookings')
      }
    } catch {
      toast.error('Could not load dining bookings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookings()

    http.get(`${SERVICE_ROUTES.restaurant}/me`)
      .then((res) => {
        const restaurantData = res.data?.data || {}
        const hours = String(restaurantData.operatingHours || '')
        const [openTime = '09:00', closeTime = '22:00'] = hours.split('-').map((t) => t.trim())
        setOperatingWindow({ openTime, closeTime })
        setIsDiningAvailable(restaurantData.isDiningAvailable !== false)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const hasCurrent = (slotsByMeal[form.mealSection] || []).length > 0
    if (hasCurrent) return
    const fallbackSection = MEAL_SECTION_ORDER.find((section) => (slotsByMeal[section] || []).length > 0) || 'BREAKFAST'
    if (fallbackSection !== form.mealSection) {
      setForm((prev) => ({ ...prev, mealSection: fallbackSection, appointmentSlot: '', bookingTime: '' }))
    }
  }, [slotsByMeal, form.mealSection])

  const onChange = (event) => {
    const { name, value } = event.target
    if (name === 'guests') {
      const nextGuests = Number(value || 1)
      setForm((prev) => ({
        ...prev,
        guests: nextGuests,
        tableType: resolveTableTypeFromGuests(nextGuests)
      }))
      return
    }
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const pickDayOption = (dayKey) => {
    if (dayKey === 'CUSTOM') {
      setForm((prev) => ({ ...prev, bookingDayOption: 'CUSTOM' }))
      return
    }
    const option = DAY_OPTIONS.find((item) => item.key === dayKey)
    if (!option) return
    setForm((prev) => ({
      ...prev,
      bookingDayOption: dayKey,
      bookingDate: getDateStringFromOffset(option.offset)
    }))
  }

  const pickMealSection = (mealSection) => {
    setForm((prev) => ({
      ...prev,
      mealSection,
      appointmentSlot: '',
      bookingTime: ''
    }))
  }

  const resetForm = () => {
    setForm(defaultForm)
    setEditingId('')
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    if (!isDiningAvailable) {
      toast.error('Dining is currently disabled in profile settings')
      return
    }
    if (!form.appointmentSlot) {
      toast.error('Please select a meal slot')
      return
    }
    if (!form.bookingDate) {
      toast.error('Please select booking date')
      return
    }
    try {
      const payload = {
        ...form,
        bookingTime: form.bookingTime || (form.appointmentSlot || '').split('-')[0]?.trim() || '',
        guests: Number(form.guests || 1)
      }

      if (editingId) {
        const response = await http.put(`${SERVICE_ROUTES.dining}/${editingId}`, payload)
        if (!response.data?.success) {
          toast.error(response.data?.message || 'Update failed')
          return
        }
        toast.success('Dining booking updated')
      } else {
        const response = await http.post(`${SERVICE_ROUTES.dining}/add`, payload)
        if (!response.data?.success) {
          toast.error(response.data?.message || 'Create failed')
          return
        }
        toast.success('Dining booking added')
      }

      resetForm()
      fetchBookings()
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Request failed')
    }
  }

  const onEdit = (booking) => {
    setEditingId(booking._id)
    setForm({
      customerName: booking.customerName || '',
      phone: booking.phone || '',
      tableNumber: booking.tableNumber || '',
      tableType: booking.tableType || resolveTableTypeFromGuests(booking.guests || 1),
      bookingDate: booking.bookingDate ? new Date(booking.bookingDate).toISOString().slice(0, 10) : '',
      bookingDayOption: resolveDayOption(booking.bookingDate),
      mealSection: resolveMealSectionFromSlot(booking.appointmentSlot),
      appointmentSlot: booking.appointmentSlot || '',
      bookingTime: booking.bookingTime || '',
      guests: booking.guests || 1,
      status: booking.status || 'BOOKED',
      notes: booking.notes || ''
    })
  }

  const onDelete = async (id) => {
    try {
      const response = await http.delete(`${SERVICE_ROUTES.dining}/${id}`)
      if (!response.data?.success) {
        toast.error(response.data?.message || 'Delete failed')
        return
      }
      toast.success('Dining booking deleted')
      fetchBookings()
    } catch {
      toast.error('Delete failed')
    }
  }

  const sortedRows = useMemo(
    () => [...bookings].sort((a, b) => new Date(a.bookingDate) - new Date(b.bookingDate)),
    [bookings]
  )

  const formDisabled = !isDiningAvailable

  return (
    <section className='module-page dining-page'>
      <div className='module-header'>
        <h2>Dining Table Booking</h2>
        <p>Create, update and delete table reservations for your restaurant.</p>
      </div>

      <div className={`dining-availability-pill ${isDiningAvailable ? 'enabled' : 'disabled'}`}>
        Dining Availability: {isDiningAvailable ? 'Enabled' : 'Disabled (enable in Profile)'}
      </div>

      <form className='form-card dining-form' onSubmit={onSubmit}>
        <label>Customer Details</label>
        <div className='booking-basic-grid'>
          <div className='dining-field'>
            <label>Customer Name</label>
          <input name='customerName' value={form.customerName} onChange={onChange} required disabled={formDisabled} />
          </div>
          <div className='dining-field'>
            <label>Phone</label>
          <input name='phone' value={form.phone} onChange={onChange} disabled={formDisabled} />
          </div>
        </div>

        <label>Select Day</label>
        <div className='quick-date-row'>
          {DAY_OPTIONS.map((item) => (
            <button
              key={item.key}
              type='button'
              className={`quick-pill ${form.bookingDayOption === item.key ? 'active' : ''}`}
              onClick={() => pickDayOption(item.key)}
              disabled={formDisabled}
            >
              {item.label}
            </button>
          ))}
        </div>

        {form.bookingDayOption === 'CUSTOM' && (
          <>
          <label>Booking Date</label>
          <input type='date' name='bookingDate' value={form.bookingDate} onChange={onChange} required disabled={formDisabled} />
          </>
        )}

        <label>Meal Section</label>
        <div className='meal-section-row'>
          {MEAL_SECTION_ORDER.map((mealKey) => (
            <button
              key={mealKey}
              type='button'
              className={`meal-pill ${form.mealSection === mealKey ? 'active' : ''}`}
              onClick={() => pickMealSection(mealKey)}
              disabled={formDisabled || (slotsByMeal[mealKey] || []).length === 0}
            >
              {mealKey} ({(slotsByMeal[mealKey] || []).length})
            </button>
          ))}
        </div>

        <label>Available Slots</label>
        <div className='slot-grid'>
          {currentMealSlots.map((slot) => (
            <button
              type='button'
              key={slot.label}
              className={`slot-pill ${form.appointmentSlot === slot.label ? 'active' : ''}`}
              onClick={() => setForm((prev) => ({
                ...prev,
                appointmentSlot: slot.label,
                bookingTime: slot.bookingTime
              }))}
              disabled={formDisabled}
            >
              {slot.label}
            </button>
          ))}
        </div>

        <label>Table & Booking Info</label>
        <div className='dining-grid'>
          <div className='dining-field'>
          <label>Table Number</label>
          <input name='tableNumber' value={form.tableNumber} onChange={onChange} required disabled={formDisabled} />
          </div>
          <div className='dining-field'>
          <label>Guests</label>
          <input type='number' min='1' max='50' name='guests' value={form.guests} onChange={onChange} required disabled={formDisabled} />
          </div>
          <div className='dining-field'>
          <label>Table Type</label>
          <select name='tableType' value={form.tableType} onChange={onChange} disabled={formDisabled}>
            {tableTypeOptions.map((type) => (
              <option key={type} value={type}>{type.replace('_', ' ')}</option>
            ))}
          </select>
          </div>
          <div className='dining-field'>
          <label>Status</label>
          <select name='status' value={form.status} onChange={onChange} disabled={formDisabled}>
            {statusOptions.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          </div>
        </div>

        {!form.appointmentSlot && <p className='slot-hint'>Please select a slot from Breakfast/Lunch/Dinner.</p>}

        <label>Notes</label>
        <textarea name='notes' value={form.notes} onChange={onChange} rows={3} disabled={formDisabled} />
        <div className='row-actions'>
          <button type='submit' className='booking-submit-btn' disabled={formDisabled}>{editingId ? 'Update Booking' : 'Add Booking'}</button>
          {editingId && <button type='button' className='table-action danger booking-cancel-btn' onClick={resetForm}>Cancel Edit</button>}
        </div>
      </form>

      <div className='table-wrap dining-table-wrap'>
        {loading ? (
          <p className='dining-loading'>Loading bookings...</p>
        ) : (
          <table className='restaurant-table'>
            <thead>
              <tr>
                <th>Date</th>
                <th>Slot</th>
                <th>Time</th>
                <th>Table</th>
                <th>Table Type</th>
                <th>Customer</th>
                <th>Guests</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((booking) => (
                <tr key={booking._id}>
                  <td>{new Date(booking.bookingDate).toLocaleDateString()}</td>
                  <td>{booking.appointmentSlot || '-'}</td>
                  <td>{booking.bookingTime}</td>
                  <td>{booking.tableNumber}</td>
                  <td>{String(booking.tableType || resolveTableTypeFromGuests(booking.guests)).replace('_', ' ')}</td>
                  <td>
                    <div>{booking.customerName}</div>
                    {booking.phone && <small>{booking.phone}</small>}
                  </td>
                  <td>{booking.guests}</td>
                  <td>
                    <span className={`status-badge ${String(booking.status || '').toLowerCase()}`}>{booking.status}</span>
                  </td>
                  <td>
                    <div className='row-actions'>
                      <button type='button' className='table-action' onClick={() => onEdit(booking)}>Edit</button>
                      <button type='button' className='table-action danger' onClick={() => onDelete(booking._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!sortedRows.length && (
                <tr>
                  <td colSpan='9' className='empty-state'>No dining bookings found.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  )
}

export default Dining
