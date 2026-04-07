import { useEffect, useMemo, useState } from 'react'
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import KpiCards from '../../components/KpiCards'
import { SERVICE_ROUTES, WS_URL } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'

const Dashboard = () => {
  const [realtimeEvent, setRealtimeEvent] = useState('Waiting for live orders...')
  const { rows } = useRestaurantResource({ endpoint: `${SERVICE_ROUTES.restaurant}/analytics` })

  useEffect(() => {
    const socket = new WebSocket(WS_URL)
    socket.onmessage = (event) => setRealtimeEvent(event.data)
    socket.onerror = () => setRealtimeEvent('Realtime feed unavailable')
    return () => socket.close()
  }, [])

  const analytics = rows?.[0] || {}

  const kpis = useMemo(
    () => [
      { label: 'Today Orders', value: analytics.todayOrders || 0, delta: '+8.2%', positive: true },
      { label: 'Pending Orders', value: analytics.pendingOrders || 0, delta: 'Realtime queue', positive: false },
      { label: 'Today Revenue', value: `₹${analytics.todayRevenue || 0}`, delta: '+5.6%', positive: true },
      { label: 'Avg Rating', value: analytics.rating || 0, delta: 'Customer sentiment', positive: true }
    ],
    [analytics]
  )

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Restaurant Operations Dashboard</h2>
        <p>Live order pipeline, earnings snapshot and operational intelligence.</p>
      </div>
      <KpiCards items={kpis} />
      
      <div className='panel-grid' style={{ marginBottom: "20px" }}>
        <article className='panel-card' style={{ gridColumn: "1 / -1", height: "320px" }}>
          <h4>Today's Real-Time Earnings Tracking</h4>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.chartData || []} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.9}/>
                  <stop offset="95%" stopColor="#004d40" stopOpacity={0.6}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.2)" />
              <XAxis dataKey="time" stroke="#a0aec0" />
              <YAxis stroke="#a0aec0" />
              <Tooltip cursor={{fill: 'rgba(255,255,255,0.1)'}} />
              <Bar dataKey="sales" fill="url(#colorSales)" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </article>
      </div>

      <div className='panel-grid'>
        <article className='panel-card'>
          <h4>Peak Demand</h4>
          <p>{analytics.peakWindow || '12:00-14:00, 19:00-22:00'}</p>
        </article>
        <article className='panel-card'>
          <h4>Delivery SLA</h4>
          <p>{analytics.deliverySla || '92% on-time handover'}</p>
        </article>
        <article className='panel-card'>
          <h4>Realtime Feed</h4>
          <p>{realtimeEvent}</p>
        </article>
      </div>
    </section>
  )
}

export default Dashboard
