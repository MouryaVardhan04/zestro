import { toast } from 'react-toastify'
import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'

const Reviews = () => {
  const { rows, loading, error, fetchRows } = useRestaurantResource({ endpoint: SERVICE_ROUTES.reviews })

  const respond = async (row) => {
    const text = window.prompt('Response to customer review:')
    if (!text) return
    try {
      await http.post(`${SERVICE_ROUTES.reviews}/${row.id || row._id}/reply`, { text })
      toast.success('Response posted')
      fetchRows()
    } catch {
      toast.error('Could not post response')
    }
  }

  const report = async (row) => {
    try {
      await http.post(`${SERVICE_ROUTES.reviews}/${row.id || row._id}/report`)
      toast.success('Review reported')
    } catch {
      toast.error('Failed to report review')
    }
  }

  const columns = [
    {
      key: 'rating',
      title: 'Rating',
      render: (value) => {
        const score = Math.max(0, Math.min(5, Number(value || 0)))
        const filled = Math.round(score)
        return (
          <span>{'★'.repeat(filled)}{'☆'.repeat(5 - filled)} ({score.toFixed(1)})</span>
        )
      }
    },
    {
      key: 'sourceType',
      title: 'For',
      render: (_, row) => row?.sourceType === 'FOOD' ? `Food • ${row?.foodName || '-'}` : 'Restaurant'
    },
    { key: 'customerName', title: 'Customer' },
    { key: 'comment', title: 'Comment' },
    {
      key: 'actions',
      title: 'Actions',
      render: (_, row) => (
        <div className='row-actions'>
          <button className='table-action' onClick={() => respond(row)}>Reply</button>
          <button className='table-action danger' onClick={() => report(row)}>Report</button>
        </div>
      )
    }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Reviews & Ratings</h2>
        <p>Monitor customer sentiment, respond to feedback and report fake reviews.</p>
      </div>
      {loading ? <p>Loading reviews...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No reviews found'} />}
    </section>
  )
}

export default Reviews
