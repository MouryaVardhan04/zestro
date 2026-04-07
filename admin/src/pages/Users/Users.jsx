import { useState } from 'react'
import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'
import { http } from '../../services/http'

const Users = () => {
  const [search, setSearch] = useState('')
  const { rows, loading, error, fetchRows } = useAdminResource({ endpoint: SERVICE_ROUTES.users, immediate: true })

  const toggleBlock = async (user) => {
    try {
      await http.patch(`${SERVICE_ROUTES.users}/${user.id || user._id}/status`, { blocked: !user.blocked })
      toast.success(`User ${user.blocked ? 'unblocked' : 'blocked'}`)
      fetchRows({ q: search })
    } catch (e) {
      toast.error(e?.response?.data?.message || 'Failed to update user')
    }
  }

  const columns = [
    { key: 'name', title: 'Name' },
    { key: 'email', title: 'Email' },
    { key: 'orders', title: 'Orders', render: (v) => v ?? 0 },
    { key: 'riskFlag', title: 'Suspicious', render: (v) => (v ? 'Yes' : 'No') },
    {
      key: 'blocked',
      title: 'Action',
      render: (_, row) => (
        <button className='table-action' onClick={() => toggleBlock(row)}>
          {row.blocked ? 'Unblock' : 'Block'}
        </button>
      )
    }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>User Management</h2>
        <p>Search profiles, monitor risk flags, and enforce account controls.</p>
      </div>
      <div className='toolbar'>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder='Search user by email or name' />
        <button onClick={() => fetchRows({ q: search })}>Search</button>
      </div>
      {loading ? <p>Loading users...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No users found'} />}
    </section>
  )
}

export default Users
