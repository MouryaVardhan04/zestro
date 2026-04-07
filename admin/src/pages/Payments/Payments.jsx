import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'

const Payments = () => {
  const { rows, loading, error } = useAdminResource({ endpoint: SERVICE_ROUTES.payments })

  const columns = [
    { key: 'paymentId', title: 'Payment ID' },
    { key: 'orderId', title: 'Order' },
    { key: 'amount', title: 'Amount', render: (v) => `₹${v}` },
    { key: 'method', title: 'Method' },
    { key: 'commission', title: 'Commission', render: (v) => `₹${v || 0}` },
    { key: 'status', title: 'Status' }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Payments & Settlements</h2>
        <p>Track payment outcomes, commissions, disputes and settlement readiness.</p>
      </div>
      {loading ? <p>Loading transactions...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No transactions found'} />}
    </section>
  )
}

export default Payments
