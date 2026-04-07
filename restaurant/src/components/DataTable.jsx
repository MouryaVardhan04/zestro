const DataTable = ({ columns = [], rows = [], empty = 'No data available' }) => {
  if (!rows.length) return <p className='empty-state'>{empty}</p>

  return (
    <div className='table-wrap'>
      <table className='restaurant-table'>
        <thead>
          <tr>
            {columns.map((col) => <th key={col.key}>{col.title}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id || row._id || idx}>
              {columns.map((col) => (
                <td key={`${row.id || row._id || idx}-${col.key}`}>
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default DataTable
