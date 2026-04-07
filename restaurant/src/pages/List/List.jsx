import React, { useEffect, useMemo, useState } from 'react'
import './List.css'
import { url, currency } from '../../assets/assets'
import { toast } from 'react-toastify';
import { http } from '../../services/http';
import { SERVICE_ROUTES } from '../../config/services';

const List = () => {

  const [list, setList] = useState([]);
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('latest')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [editingItem, setEditingItem] = useState(null)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    price: '',
    catalog: '',
    subCategory: '',
    discountPct: '',
    tags: '',
    veg: true,
    available: true
  })

  const fetchList = async () => {
    const response = await http.get(`${SERVICE_ROUTES.menu}/restaurant/list`)
    if (response.data.success) {
      setList(response.data.data);
    }
    else {
      toast.error("Error")
    }
  }

  const removeFood = async (foodId) => {
    const response = await http.post(`${SERVICE_ROUTES.menu}/restaurant/remove`, {
      id: foodId
    })
    await fetchList();
    if (response.data.success) {
      toast.success(response.data.message);
    }
    else {
      toast.error("Error")
    }
  }

  const toggleAvailability = async (foodId, available) => {
    const response = await http.post(`${SERVICE_ROUTES.menu}/restaurant/update-availability`, {
      id: foodId,
      available: !available
    })
    if (response.data.success) {
      toast.success('Availability updated')
      await fetchList()
    } else {
      toast.error('Error updating availability')
    }
  }

  const openEditPopup = (item) => {
    setEditingItem(item)
    setEditForm({
      name: item.name || '',
      description: item.description || '',
      price: item.price || '',
      catalog: item.catalog || '',
      subCategory: item.subCategory || item.category || '',
      discountPct: item.discountPct || 0,
      tags: item.tags || '',
      veg: Boolean(item.veg !== false), // Default to true if not specified
      available: Boolean(item.available)
    })
  }

  const closeEditPopup = () => {
    setEditingItem(null)
  }

  const saveEdit = async () => {
    if (!editingItem) return
    const response = await http.post(`${SERVICE_ROUTES.menu}/restaurant/update`, {
      id: editingItem._id,
      ...editForm
    })

    if (response.data.success) {
      toast.success('Menu item updated')
      closeEditPopup()
      fetchList()
    } else {
      toast.error(response.data.message || 'Failed to update item')
    }
  }

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    let items = [...list]

    if (selectedCategory !== 'all') {
      items = items.filter((item) => (item.catalog || item.category || 'Uncategorized') === selectedCategory)
    }

    if (q) {
      items = items.filter((item) => {
        const haystack = [
          item.name,
          item.description,
          item.catalog,
          item.subCategory,
          item.category,
          item.tags
        ].join(' ').toLowerCase()
        return haystack.includes(q)
      })
    }

    switch (sortBy) {
      case 'name-asc':
        items.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
        break
      case 'price-asc':
        items.sort((a, b) => Number(a.price || 0) - Number(b.price || 0))
        break
      case 'price-desc':
        items.sort((a, b) => Number(b.price || 0) - Number(a.price || 0))
        break
      case 'available-first':
        items.sort((a, b) => Number(Boolean(b.available)) - Number(Boolean(a.available)))
        break
      case 'category-asc':
        items.sort((a, b) => String(a.catalog || a.category || '').localeCompare(String(b.catalog || b.category || '')))
        break
      case 'latest':
      default:
        items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        break
    }

    return items
  }, [list, searchTerm, sortBy, selectedCategory])

  const categoryOptions = useMemo(() => {
    return [...new Set(list.map((item) => item.catalog || item.category || 'Uncategorized'))].sort((a, b) => a.localeCompare(b))
  }, [list])

  const groupedItems = useMemo(() => {
    return filteredList.reduce((acc, item) => {
      const key = item.catalog || item.category || 'Uncategorized'
      if (!acc[key]) acc[key] = []
      acc[key].push(item)
      return acc
    }, {})
  }, [filteredList])

  useEffect(() => {
    fetchList();
  }, [])

  return (
    <div className='list add flex-col'>
      <p>Menu List</p>

      <div className='menu-controls'>
        <input
          type='text'
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value='latest'>Sort: Latest</option>
          <option value='name-asc'>Sort: Name A-Z</option>
          <option value='price-asc'>Sort: Price Low-High</option>
          <option value='price-desc'>Sort: Price High-Low</option>
          <option value='category-asc'>Sort: Category A-Z</option>
          <option value='available-first'>Sort: Available First</option>
        </select>
      </div>

      <div className='category-filter-row'>
        <button
          type='button'
          className={`category-pill ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          All Categories
        </button>
        {categoryOptions.map((category) => (
          <button
            key={category}
            type='button'
            className={`category-pill ${selectedCategory === category ? 'active' : ''}`}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {Object.entries(groupedItems).map(([categoryName, items]) => (
        <section key={categoryName} className='menu-category-section'>
          <h3 className='menu-category-title'>{categoryName}</h3>
          <div className='menu-card-grid'>
            {items.map((item, index) => {
              return (
                <div key={`${categoryName}-${index}`} className='menu-card'>
                  <button className='card-edit-btn' onClick={() => openEditPopup(item)} type='button'>Edit</button>
                  <img src={`${url}/images/` + item.image} alt={item.name} />
                  <div className='menu-card-content'>
                    <h4>{item.name}</h4>
                    <p className='menu-card-description'>{item.description || '-'}</p>
                    <div className='menu-card-meta'>
                      <span>{currency}{item.price}</span>
                      <span>{item.discountPct || 0}% off</span>
                    </div>
                    <div className='menu-card-meta'>
                      <span>{item.catalog || 'Meals'}</span>
                      <span>{item.subCategory || item.category}</span>
                    </div>
                    <div className='menu-card-meta'>
                      <span>⭐ {Number(item.rating || 0).toFixed(1)}</span>
                      <span>{Number(item.reviewCount || 0)} reviews</span>
                    </div>
                    <div className='availability-row'>
                      <span>{item.available ? 'Available' : 'Out of stock'}</span>
                      <button
                        type='button'
                        className={`availability-switch ${item.available ? 'on' : ''}`}
                        onClick={() => toggleAvailability(item._id, item.available)}
                        aria-label='Toggle availability'
                      >
                        <span className='availability-knob' />
                      </button>
                    </div>
                    <button className='table-action danger' onClick={() => removeFood(item._id)}>Remove</button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ))}

      {editingItem && (
        <div className='edit-popup-overlay' onClick={closeEditPopup}>
          <div className='edit-popup' onClick={(e) => e.stopPropagation()}>
            <h3>Edit Menu Item</h3>
            <input value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} />
            <textarea rows={4} value={editForm.description} onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))} />
            <input type='number' value={editForm.price} onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))} />
            <input value={editForm.catalog} onChange={(e) => setEditForm((p) => ({ ...p, catalog: e.target.value }))} />
            <input value={editForm.subCategory} onChange={(e) => setEditForm((p) => ({ ...p, subCategory: e.target.value }))} />
            <input type='number' value={editForm.discountPct} onChange={(e) => setEditForm((p) => ({ ...p, discountPct: e.target.value }))} />
            <input value={editForm.tags} onChange={(e) => setEditForm((p) => ({ ...p, tags: e.target.value }))} />
            <div className='edit-veg-nonveg'>
              <p>Food Type</p>
              <div className='veg-nonveg-options'>
                <label className={`veg-option ${editForm.veg ? 'active' : ''}`}>
                  <input
                    type='radio'
                    name='edit-veg'
                    checked={editForm.veg}
                    onChange={() => setEditForm((prev) => ({ ...prev, veg: true }))}
                  />
                  <span className='veg-icon'>🟢</span>
                  Vegetarian
                </label>
                <label className={`nonveg-option ${!editForm.veg ? 'active' : ''}`}>
                  <input
                    type='radio'
                    name='edit-veg'
                    checked={!editForm.veg}
                    onChange={() => setEditForm((prev) => ({ ...prev, veg: false }))}
                  />
                  <span className='nonveg-icon'>🔴</span>
                  Non-Vegetarian
                </label>
              </div>
            </div>
            <label className='checkbox-row'>
              <input type='checkbox' checked={editForm.available} onChange={(e) => setEditForm((p) => ({ ...p, available: e.target.checked }))} />
              Available
            </label>

            <div className='row-actions'>
              <button className='table-action' type='button' onClick={saveEdit}>Save</button>
              <button className='table-action danger' type='button' onClick={closeEditPopup}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default List
