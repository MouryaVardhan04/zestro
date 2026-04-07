import { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'
import './Inventory.css'

const defaultItem = {
  name: '',
  category: '',
  unit: '',
  price: 0,
  stock: 0,
  minStock: 0,
  required: false,
  vendor: ''
}

const normalizeRows = (raw) => {
  if (Array.isArray(raw)) return raw
  if (Array.isArray(raw?.data)) return raw.data
  if (Array.isArray(raw?.items)) return raw.items
  return []
}

const Inventory = () => {
  const { rows, loading, error, fetchRows } = useRestaurantResource({
    endpoint: SERVICE_ROUTES.inventory,
    query: { requiredOnly: true }
  })

  const [form, setForm] = useState(defaultItem)
  const [editingId, setEditingId] = useState('')
  const [showAllPopup, setShowAllPopup] = useState(false)
  const [showFormPopup, setShowFormPopup] = useState(false)
  const [allRows, setAllRows] = useState([])
  const [allLoading, setAllLoading] = useState(false)
  const [allError, setAllError] = useState('')
  const [searchText, setSearchText] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [requiredSearchText, setRequiredSearchText] = useState('')
  const [requiredCategoryFilter, setRequiredCategoryFilter] = useState('ALL')

  const requiredCategories = useMemo(
    () => ['ALL', ...new Set(rows.map((r) => r.category).filter(Boolean))],
    [rows]
  )

  const filteredRequiredRows = useMemo(() => {
    const text = requiredSearchText.trim().toLowerCase()
    return rows
      .filter((row) => (requiredCategoryFilter === 'ALL' ? true : row.category === requiredCategoryFilter))
      .filter((row) => {
        if (!text) return true
        return (
          String(row.name || '').toLowerCase().includes(text) ||
          String(row.vendor || '').toLowerCase().includes(text)
        )
      })
  }, [rows, requiredSearchText, requiredCategoryFilter])

  const categories = useMemo(
    () => ['ALL', ...new Set(allRows.map((r) => r.category).filter(Boolean))],
    [allRows]
  )

  const filteredAllRows = useMemo(() => {
    const text = searchText.trim().toLowerCase()
    return allRows
      .filter((row) => !row.required)
      .filter((row) => (categoryFilter === 'ALL' ? true : row.category === categoryFilter))
      .filter((row) => {
        if (!text) return true
        return (
          String(row.name || '').toLowerCase().includes(text) ||
          String(row.vendor || '').toLowerCase().includes(text)
        )
      })
  }, [allRows, searchText, categoryFilter])

  const fetchAllRows = async () => {
    try {
      setAllLoading(true)
      setAllError('')
      const response = await http.get(SERVICE_ROUTES.inventory, { params: { catalog: 'all' } })
      setAllRows(normalizeRows(response.data))
    } catch (e) {
      setAllError(e?.response?.data?.message || e?.message || 'Failed to load inventory items')
      setAllRows([])
    } finally {
      setAllLoading(false)
    }
  }

  const openAllInventoryPopup = async () => {
    setSearchText('')
    setCategoryFilter('ALL')
    setShowAllPopup(true)
    await fetchAllRows()
  }

  const openNewInventoryPopup = () => {
    setEditingId('')
    setForm(defaultItem)
    setShowFormPopup(true)
  }

  const toPayload = () => ({
    name: form.name.trim(),
    category: form.category.trim(),
    unit: form.unit.trim(),
    price: Number(form.price || 0),
    stock: Number(form.stock || 0),
    minStock: Number(form.minStock || 0),
    required: Boolean(form.required),
    vendor: form.vendor.trim(),
    lastUpdated: new Date().toISOString()
  })

  const resetForm = () => {
    setForm(defaultItem)
    setEditingId('')
    setShowFormPopup(false)
  }

  const saveItem = async (e) => {
    e.preventDefault()

    if (!form.name.trim() || !form.category.trim() || !form.unit.trim()) {
      toast.error('Please fill name, category and unit')
      return
    }

    try {
      if (editingId) {
        await http.put(`${SERVICE_ROUTES.inventory}/${editingId}`, toPayload())
        toast.success('Inventory item updated')
      } else {
        await http.post(SERVICE_ROUTES.inventory, toPayload())
        toast.success('Inventory item created')
      }
      resetForm()
      fetchRows()
      if (showAllPopup) fetchAllRows()
    } catch {
      toast.error('Inventory save failed')
    }
  }

  const editItem = (row) => {
    setEditingId(row._id)
    setForm({
      name: row.name || '',
      category: row.category || '',
      unit: row.unit || '',
      price: Number(row.price || 0),
      stock: Number(row.stock || 0),
      minStock: Number(row.minStock || 0),
      required: Boolean(row.required),
      vendor: row.vendor || ''
    })
    setShowFormPopup(true)
  }

  const markRequired = async (row, forceRequired = true) => {
    try {
      try {
        await http.put(`${SERVICE_ROUTES.inventory}/${row._id}`, {
          required: forceRequired,
          lastUpdated: new Date().toISOString()
        })
      } catch {
        if (!forceRequired) throw new Error('update-failed')
        await http.post(SERVICE_ROUTES.inventory, {
          name: row.name,
          category: row.category,
          unit: row.unit,
          price: Number(row.price || 0),
          stock: Number(row.stock || 0),
          minStock: Number(row.minStock || 0),
          required: true,
          vendor: row.vendor || '',
          lastUpdated: new Date().toISOString()
        })
      }
      toast.success(forceRequired ? 'Marked as required' : 'Marked as not required')
      fetchRows()
      if (showAllPopup) {
        if (forceRequired) {
          setAllRows((prev) => prev.filter((item) => item._id !== row._id))
        } else {
          fetchAllRows()
        }
      }
    } catch {
      toast.error('Status update failed')
    }
  }

  const requiredColumns = [
    { key: 'name', title: 'Item Name' },
    { key: 'category', title: 'Category' },
    { key: 'unit', title: 'Unit' },
    { key: 'price', title: 'Price', render: (v) => `₹${Number(v || 0).toFixed(2)}` },
    { key: 'stock', title: 'Stock' },
    { key: 'minStock', title: 'Min Stock' },
    { key: 'required', title: 'Required', render: (v) => (v ? 'Yes' : 'No') },
    { key: 'vendor', title: 'Vendor' },
    {
      key: 'lastUpdated',
      title: 'Last Updated',
      render: (v) => (v ? new Date(v).toLocaleString() : '-')
    },
    {
      key: 'action',
      title: 'Action',
      render: (_, row) => (
        <div className='row-actions'>
          <button className='table-action' type='button' onClick={() => editItem(row)}>Edit</button>
          <button className='table-action danger' type='button' onClick={() => markRequired(row, false)}>Delete</button>
        </div>
      )
    }
  ]

  const popupColumns = [
    { key: 'name', title: 'Item Name' },
    { key: 'category', title: 'Category' },
    { key: 'stock', title: 'Stock' },
    { key: 'minStock', title: 'Min Stock' },
    { key: 'unit', title: 'Unit' },
    { key: 'required', title: 'Required', render: (v) => (v ? 'Yes' : 'No') },
    { key: 'vendor', title: 'Vendor' },
    {
      key: 'lastUpdated',
      title: 'Last Updated',
      render: (v) => (v ? new Date(v).toLocaleString() : '-')
    },
    {
      key: 'action',
      title: 'Action',
      render: (_, row) => (
        <div className='row-actions'>
          <button className='table-action' type='button' onClick={() => markRequired(row, true)}>Add</button>
        </div>
      )
    }
  ]

  return (
    <section className='module-page inventory-page'>
      <div className='module-header'>
        <h2>Inventory Management</h2>
        <p>Only required inventory is shown here.</p>
      </div>

      <div className='inventory-top-actions'>
        <button className='table-action' type='button' onClick={openAllInventoryPopup}>Add Inventory</button>
        <button className='table-action' type='button' onClick={openNewInventoryPopup}>Add New Inventory</button>
      </div>

      <div className='inventory-filter-row'>
        <input
          value={requiredSearchText}
          onChange={(e) => setRequiredSearchText(e.target.value)}
          placeholder='Search required items by name or vendor'
        />
        <select value={requiredCategoryFilter} onChange={(e) => setRequiredCategoryFilter(e.target.value)}>
          {requiredCategories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      {loading && !rows.length ? <p>Loading required inventory...</p> : <DataTable columns={requiredColumns} rows={filteredRequiredRows} empty={error || 'No required inventory found'} />}

      {showAllPopup && (
        <div className='inventory-modal-overlay' onClick={() => setShowAllPopup(false)}>
          <div className='inventory-modal-card inventory-modal-large' onClick={(e) => e.stopPropagation()}>
            <div className='inventory-modal-header'>
              <h3>All Inventory Items</h3>
              <button type='button' className='table-action danger' onClick={() => setShowAllPopup(false)}>Close</button>
            </div>

            <div className='inventory-filter-row'>
              <input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder='Search non-required items by name or vendor'
              />
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>

            {allLoading && !allRows.length ? (
              <p>Loading inventory...</p>
            ) : (
              <DataTable columns={popupColumns} rows={filteredAllRows} empty={allError || 'No inventory items found'} />
            )}

            {!allLoading && !filteredAllRows.length && !allError && (
              <p className='empty-state'>No items match current filters. Try category = ALL.</p>
            )}
          </div>
        </div>
      )}

      {showFormPopup && (
        <div className='inventory-modal-overlay' onClick={resetForm}>
          <div className='inventory-modal-card' onClick={(e) => e.stopPropagation()}>
            <div className='inventory-modal-header'>
              <h3>{editingId ? 'Edit Inventory' : 'Add New Inventory'}</h3>
              <button type='button' className='table-action danger' onClick={resetForm}>Close</button>
            </div>

            <form className='inventory-form' onSubmit={saveItem}>
              <div className='inventory-grid-two'>
                <div className='flex-col'>
                  <label>Item Name</label>
                  <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
                </div>
                <div className='flex-col'>
                  <label>Category</label>
                  <input value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} required />
                </div>
                <div className='flex-col'>
                  <label>Unit</label>
                  <input value={form.unit} onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))} required />
                </div>
                <div className='flex-col'>
                  <label>Vendor</label>
                  <input value={form.vendor} onChange={(e) => setForm((p) => ({ ...p, vendor: e.target.value }))} />
                </div>
                <div className='flex-col'>
                  <label>Price</label>
                  <input type='number' min='0' step='0.01' value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))} />
                </div>
                <div className='flex-col'>
                  <label>Stock</label>
                  <input type='number' min='0' value={form.stock} onChange={(e) => setForm((p) => ({ ...p, stock: Number(e.target.value) }))} />
                </div>
                <div className='flex-col'>
                  <label>Min Stock</label>
                  <input type='number' min='0' value={form.minStock} onChange={(e) => setForm((p) => ({ ...p, minStock: Number(e.target.value) }))} />
                </div>
                <label className='checkbox-row inventory-required-check'>
                  <input type='checkbox' checked={form.required} onChange={(e) => setForm((p) => ({ ...p, required: e.target.checked }))} />
                  Required Item
                </label>
              </div>

              <div className='inventory-actions'>
                <button className='table-action' type='submit'>{editingId ? 'Update Inventory' : 'Create Inventory'}</button>
                <button className='table-action danger' type='button' onClick={resetForm}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}

export default Inventory
