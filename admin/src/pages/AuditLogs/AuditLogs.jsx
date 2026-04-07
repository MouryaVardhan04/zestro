import DataTable from '../../components/DataTable'
import { SERVICE_ROUTES } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'

const AuditLogs = () => {
  const { rows, loading, error } = useAdminResource({ endpoint: SERVICE_ROUTES.audit })

  const columns = [
    { key: 'timestamp', title: 'Time' },
    { key: 'admin', title: 'Admin' },
    { key: 'role', title: 'Role' },
    { key: 'action', title: 'Action' },
    { key: 'target', title: 'Target' },
    { key: 'ip', title: 'IP Address' }
  ]

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Audit Logs</h2>
        <p>Security and compliance trail of all sensitive admin operations.</p>
      </div>
      {loading ? <p>Loading logs...</p> : <DataTable columns={columns} rows={rows} empty={error || 'No audit logs found'} />}
    </section>
  )
}

export default AuditLogs
