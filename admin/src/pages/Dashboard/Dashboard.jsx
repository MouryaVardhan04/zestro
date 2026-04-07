import { useEffect, useMemo, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import KpiCards from '../../components/KpiCards'
import { SERVICE_ROUTES, WS_URL } from '../../config/services'
import useAdminResource from '../../hooks/useAdminResource'

const Dashboard = () => {
  const [realtimeEvent, setRealtimeEvent] = useState('Waiting for events...')
  const { rows } = useAdminResource({ endpoint: SERVICE_ROUTES.analytics })

  useEffect(() => {
    const socket = new WebSocket(WS_URL)
    socket.onmessage = (event) => setRealtimeEvent(event.data)
    socket.onerror = () => setRealtimeEvent('Realtime feed unavailable')
    return () => socket.close()
  }, [])

  const analytics = rows?.[0] || {}

  const kpis = useMemo(
    () => [
      { label: 'Total Orders', value: analytics.totalOrders || 0, delta: '+6.2% today', positive: true },
      { label: 'Gross Revenue', value: `₹${analytics.revenue || 0}`, delta: '+4.9% week', positive: true },
      { label: 'Complaint Resolution', value: `${analytics.resolutionRate || 0}%`, delta: 'Within SLA', positive: true },
      { label: 'Delayed Orders', value: analytics.delayedOrders || 0, delta: 'Watchlist', positive: false }
    ],
    [analytics]
  )

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Platform Analytics</h2>
        <p>Unified view from Orders, Payments, Delivery, and Complaint services.</p>
      </div>
      <KpiCards items={kpis} />
      
      <div className='panel-grid' style={{ marginBottom: "20px" }}>
        <article className='panel-card' style={{ gridColumn: "1 / -1", height: "350px" }}>
          <h4>Revenue & Order Trajectory</h4>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics.trendData || []} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff4c00" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#ff4c00" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="name" stroke="#a0aec0" />
              <YAxis stroke="#a0aec0" />
              <Tooltip overlayStyle={{ background: "rgba(0,0,0,0.8)" }} />
              <Area type="monotone" dataKey="revenue" stroke="#ff4c00" fillOpacity={1} fill="url(#colorRev)" />
            </AreaChart>
          </ResponsiveContainer>
        </article>
      </div>

      <div className='panel-grid'>
        <article className='panel-card'>
          <h4>Peak Hour Insights</h4>
          <p>{analytics.peakHours || '12:00 - 14:00, 19:00 - 22:00'}</p>
        </article>
        <article className='panel-card'>
          <h4>Top Zone</h4>
          <p>{analytics.topZone || 'Hyderabad - West'}</p>
        </article>
        <article className='panel-card'>
          <h4>Resolution SLA Distribution</h4>
          <div style={{ height: "140px", width: "100%" }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={analytics.slaData || []} cx="50%" cy="50%" innerRadius={35} outerRadius={60} fill="#8884d8" paddingAngle={5} dataKey="value">
                  <Cell key="cell-0" fill="#059669" />
                  <Cell key="cell-1" fill="#dc2626" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className='panel-card'>
          <h4>Realtime Event Feed</h4>
          <p>{realtimeEvent}</p>
        </article>
      </div>
    </section>
  )
}

export default Dashboard
