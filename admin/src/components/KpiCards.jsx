const KpiCards = ({ items = [] }) => {
  return (
    <div className='kpi-grid'>
      {items.map((item) => (
        <article className='kpi-card' key={item.label}>
          <p>{item.label}</p>
          <h3>{item.value}</h3>
          <small className={item.positive ? 'ok' : 'warn'}>{item.delta}</small>
        </article>
      ))}
    </div>
  )
}

export default KpiCards
