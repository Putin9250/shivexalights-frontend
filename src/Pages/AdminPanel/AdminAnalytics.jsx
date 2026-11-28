import React, { useState } from "react";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" });

function ActivityChart({ days, series }) {
  const [metric, setMetric] = useState(0);
  const [cursor, setCursor] = useState(null);
  const { label, values, format = String } = series[metric];
  const last = days.length - 1;
  const day = cursor ?? last;
  const peak = Math.max(1, ...values);
  const x = i => (i + .5) * 1000 / days.length;
  const y = value => 130 - value * 120 / peak;
  const points = values.map((value, i) => x(i) + "," + y(value)).join(" ");
  function inspect(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setCursor(Math.max(0, Math.min(last, Math.floor((event.clientX - rect.left) * days.length / rect.width))));
  }
  function navigate(event) {
    const keys = { ArrowLeft: day - 1, ArrowRight: day + 1, Home: 0, End: last };
    if (!(event.key in keys)) return;
    event.preventDefault();
    setCursor(Math.max(0, Math.min(last, keys[event.key])));
  }
  return <section className="activity-plot">
    <div className="metric-switch">{series.map((item, i) =>
      <button key={item.label} type="button" aria-pressed={metric === i} onClick={() => setMetric(i)}>
        <span>{item.label}</span><strong>{(item.format || String)(item.values.reduce((sum, n) => sum + n, 0))}</strong>
      </button>)}</div>
    <header><h4>{label} by day</h4><output>{dayLabel.format(days[day])} <b>{format(values[day])}</b></output></header>
    <div className="plot-frame" tabIndex={0} role="slider" aria-label={label + " by day"}
      aria-valuemin={1} aria-valuemax={days.length} aria-valuenow={day + 1}
      aria-valuetext={dayLabel.format(days[day]) + ", " + format(values[day])}
      onKeyDown={navigate} onPointerDown={inspect} onPointerMove={inspect}>
      <svg viewBox="0 0 1000 136" preserveAspectRatio="none" aria-hidden="true">
        {[10,70,130].map(v => <line key={v} x1="0" x2="1000" y1={v} y2={v} stroke="#d8e1e4" strokeDasharray="4 5" />)}
        {metric === 1 ? <>
          <polygon points={x(0)+",130 "+points+" "+x(last)+",130"} fill="#d9eeea" />
          <polyline points={points} fill="none" stroke="#28796d" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </> : values.map((v,i) => <rect key={i} x={x(i)-300/days.length} y={y(v)}
          width={600/days.length} height={130-y(v)} rx="2" fill={i === day ? "#174e53" : "#70aaa5"} />)}
        <line x1={x(day)} x2={x(day)} y1="0" y2="132" stroke="#315461" strokeDasharray="4 3" />
      </svg>
      <i style={{left: x(day)/10+"%", top: y(values[day])/136*100+"%"}} />
    </div>
    <div className="plot-dates">{[...new Set([0, Math.round(last/3),Math.round(last*2/3),last])].map(i =>
      <span key={i}>{dayLabel.format(days[i])}</span>)}</div>
  </section>;
}

function Breakdown({ title, counts }) {
  const rows = Object.entries(counts).sort((a,b) => b[1]-a[1]);
  const total = rows.reduce((sum,[,n]) => sum+n,0);
  return <section className="rank-panel"><h4>{title}</h4>
    {rows.length ? <ol>{rows.map(([label,count]) => <li key={label}>
      <span>{label}</span><b>{count}</b><small>{Math.round(count*100/total)}%</small>
      <meter min="0" max={rows[0][1]} value={count} aria-label={label} />
    </li>)}</ol> : <p>No activity for this period.</p>}
  </section>;
}

export default function AdminAnalytics({ orders, products, subscribers }) {
  const [offset, setOffset] = useState(0);

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const dayCount = offset === 0 ? now.getDate() :
    new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: dayCount }, (_, index) =>
    new Date(start.getFullYear(), start.getMonth(), index + 1));
  const end = new Date(start.getFullYear(), start.getMonth(), dayCount + 1);
  const data = { orders, products, subscribers };
  const orderCounts = Array(dayCount).fill(0);
  const orderValue = Array(dayCount).fill(0);
  const newSubscribers = Array(dayCount).fill(0);
  const statuses = Object.create(null);
  const categories = Object.create(null);
  for (const order of data.orders) {
    const date = new Date(order.createdAt);
    if (!(date >= start && date < end)) continue;
    const index = date.getDate() - 1;
    orderCounts[index] += 1;
    const status = (order.orderStatus || "Unknown").trim().toLowerCase() || "unknown";
    statuses[status] = (statuses[status] || 0) + 1;
    if (!["cancelled", "canceled"].includes(status)) orderValue[index] += Number(order.totalAmount) || 0;
  }
  for (const subscriber of data.subscribers) {
    const date = new Date(subscriber.subscribedAt);
    if (date >= start && date < end) newSubscribers[date.getDate() - 1] += 1;
  }
  for (const product of data.products) {
    const tags = new Set((product.categories || []).map((tag) => tag.trim()).filter(Boolean));
    if (!tags.size) tags.add("Uncategorized");
    for (const tag of tags) categories[tag] = (categories[tag] || 0) + 1;
  }
  const topCategories = Object.fromEntries(Object.entries(categories).sort((a, b) => b[1] - a[1]).slice(0, 8));
  return <section className="admin-analytics">
    <header className="admin-recent-heading">
      <div><h3>Store activity</h3><p>{dayLabel.format(days[0])} – {dayLabel.format(days.at(-1))}</p></div>
      <div className="analytics-controls">
      <label>Month <select value={offset} onChange={(event) => setOffset(Number(event.target.value))}>
        {Array.from({ length: 12 }, (_, index) => <option key={index} value={index}>
          {monthLabel.format(new Date(now.getFullYear(), now.getMonth() - index, 1))}
        </option>)}
      </select></label>
      </div>
    </header>
    <ActivityChart key={offset} days={days} series={[
      { label: "Orders", values: orderCounts },
      { label: "Order value excl. cancellations", values: orderValue, format: money.format },
      { label: "Newsletter signups", values: newSubscribers },
    ]} />
    <div className="rank-grid">
      <Breakdown title="Orders by status" counts={statuses} />
      <Breakdown title="Top catalog categories · all time" counts={topCategories} />
    </div>
  </section>;
}
