import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'

const Earnings = () => {
  const { rows, loading, error } = useRestaurantResource({ endpoint: SERVICE_ROUTES.payments })

  const columns = [
    { key: 'date', title: 'Date' },
    { key: 'grossAmount', title: 'Gross', render: (v) => `₹${v || 0}` },
    { key: 'commission', title: 'Commission', render: (v) => `₹${v || 0}` },
    { key: 'netAmount', title: 'Net', render: (v) => `₹${v || 0}` },
    { key: 'settlementStatus', title: 'Settlement' }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Payments & Earnings</h2>
        <p>Track daily/weekly/monthly earnings, commission deductions and settlements.</p>
      </div>
      {loading ? <p>Loading earnings...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No earning records found'} />}
    </section>
  )
}

export default Earnings
