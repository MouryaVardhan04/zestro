import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'

const Catalogs = () => {
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: SERVICE_ROUTES.catalogs })
  const [form, setForm] = useState({ name: '', category: '', unit: '', price: 0 })
  const [editingId, setEditingId] = useState('')
  const [bulkJson, setBulkJson] = useState('')
  const [filters, setFilters] = useState({ search: '', category: 'ALL', unit: 'ALL' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const resetForm = () => {
    setEditingId('')
    setForm({ name: '', category: '', unit: '', price: 0 })
  }

  const saveCatalogItem = async (e) => {
    e.preventDefault()
    try {
      if (editingId) {
        await http.put(`${SERVICE_ROUTES.catalogs}/${editingId}`, {
          name: form.name.trim(),
          category: form.category.trim(),
          unit: form.unit.trim(),
          price: Number(form.price || 0)
        })
        toast.success('Inventory item updated')
      } else {
        await http.post(SERVICE_ROUTES.catalogs, {
          name: form.name.trim(),
          category: form.category.trim(),
          unit: form.unit.trim(),
          price: Number(form.price || 0)
        })
        toast.success('Inventory item created')
      }
      resetForm()
      fetchRows()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save inventory item')
    }
  }

  const deleteCatalogItem = async (row) => {
    try {
      await http.delete(`${SERVICE_ROUTES.catalogs}/${row._id || row.id}`)
      toast.success('Inventory item removed')
      if ((row._id || row.id) === editingId) resetForm()
      fetchRows()
    } catch {
      toast.error('Failed to remove inventory item')
    }
  }

  const editCatalogItem = (row) => {
    setEditingId(row._id || row.id)
    setForm({
      name: row.name || '',
      category: row.category || '',
      unit: row.unit || '',
      price: Number(row.price || 0)
    })
  }

  const syncCatalog = async () => {
    if (!bulkJson.trim()) {
      toast.error('Paste JSON array first')
      return
    }
    try {
      const parsed = JSON.parse(bulkJson)
      if (!Array.isArray(parsed)) {
        toast.error('JSON must be an array')
        return
      }
      await http.post(`${SERVICE_ROUTES.catalogs}/sync`, { items: parsed })
      toast.success('Inventory catalog synced')
      setBulkJson('')
      fetchRows()
    } catch {
      toast.error('Failed to sync catalog')
    }
  }

  const columns = [
    { key: 'name', title: 'Name' },
    { key: 'category', title: 'Category' },
    { key: 'unit', title: 'Unit' },
    { key: 'price', title: 'Price', render: (v) => `₹${Number(v || 0).toFixed(2)}` },
    {
      key: 'action',
      title: 'Action',
      render: (_, row) => (
        <div className='row-actions'>
          <button className='table-action' onClick={() => editCatalogItem(row)}>Edit</button>
          <button className='table-action danger' onClick={() => deleteCatalogItem(row)}>Delete</button>
        </div>
      )
    }
  ]

  const categoryOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(rows.map((x) => x.category).filter(Boolean)))],
    [rows]
  )

  const unitOptions = useMemo(
    () => ['ALL', ...Array.from(new Set(rows.map((x) => x.unit).filter(Boolean)))],
    [rows]
  )

  const filteredRows = useMemo(() => {
    const keyword = filters.search.trim().toLowerCase()
    return rows.filter((row) => {
      const byKeyword = !keyword || [row.name, row.category, row.unit].filter(Boolean).join(' ').toLowerCase().includes(keyword)
      const byCategory = filters.category === 'ALL' || row.category === filters.category
      const byUnit = filters.unit === 'ALL' || row.unit === filters.unit
      return byKeyword && byCategory && byUnit
    })
  }, [rows, filters])

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize))

  useEffect(() => {
    setPage(1)
  }, [filters, pageSize])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const visibleRows = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredRows.slice(start, start + pageSize)
  }, [filteredRows, page, pageSize])

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Inventory Catalog Management</h2>
        <p>Manage global inventory items with name, category, unit and price.</p>
      </div>

      <div className='catalog-layout'>
        <form className='form-card catalog-card' onSubmit={saveCatalogItem}>
          <h3>{editingId ? 'Edit Inventory Item' : 'Create Inventory Item'}</h3>

          <label className='field-label'>Item Name</label>
          <input
            placeholder='Ex: Tomato'
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            required
          />

          <label className='field-label'>Category</label>
          <input
            placeholder='Ex: Vegetables'
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            required
          />

          <label className='field-label'>Unit</label>
          <input
            placeholder='Ex: kg / litre / packet'
            value={form.unit}
            onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
            required
          />

          <label className='field-label'>Price</label>
          <input
            type='number'
            min='0'
            step='0.01'
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: Number(e.target.value) }))}
            required
          />

          <div className='row-actions'>
            <button type='submit'>{editingId ? 'Update Item' : 'Create Item'}</button>
            {editingId && <button className='table-action danger' type='button' onClick={resetForm}>Cancel</button>}
          </div>
        </form>

        <div className='form-card catalog-card'>
          <h3>Bulk JSON Sync</h3>
          <p className='field-help'>Paste array of objects with name, category, unit, price.</p>
          <textarea
            rows={12}
            placeholder='[{"name":"Tomato","category":"Vegetables","unit":"kg","price":40}]'
            value={bulkJson}
            onChange={(e) => setBulkJson(e.target.value)}
          />
          <button type='button' onClick={syncCatalog}>Sync Catalog</button>
        </div>
      </div>

      <div className='toolbar' style={{ marginTop: 14 }}>
        <input
          placeholder='Search name/category/unit'
          value={filters.search}
          onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
        >
          {categoryOptions.map((category) => (
            <option key={category} value={category}>{category === 'ALL' ? 'All Categories' : category}</option>
          ))}
        </select>
        <select
          value={filters.unit}
          onChange={(e) => setFilters((p) => ({ ...p, unit: e.target.value }))}
        >
          {unitOptions.map((unit) => (
            <option key={unit} value={unit}>{unit === 'ALL' ? 'All Units' : unit}</option>
          ))}
        </select>
        <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
          <option value={10}>Show 10</option>
          <option value={25}>Show 25</option>
          <option value={50}>Show 50</option>
        </select>
      </div>

      <div style={{ marginTop: 14 }}>
        {loading ? <p>Loading inventory catalog...</p> : <DataTable columns={columns} rows={visibleRows} empty={error || 'No inventory catalog found'} />}
      </div>

      {!loading && filteredRows.length > 0 && (
        <div className='row-actions' style={{ marginTop: 10, justifyContent: 'space-between' }}>
          <p className='field-help'>Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredRows.length)} of {filteredRows.length}</p>
          <div className='row-actions'>
            <button className='table-action' type='button' disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <button className='table-action' type='button' disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
          </div>
        </div>
      )}
    </section>
  )
}

export default Catalogs
