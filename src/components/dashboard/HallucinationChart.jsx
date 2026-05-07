import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subHours, isAfter } from 'date-fns';

function buildChartData(logs) {
  const now = new Date();
  const hours = Array.from({ length: 24 }, (_, i) => {
    const hour = subHours(now, 23 - i);
    return { hour, label: format(hour, 'HH:mm'), total: 0, hallucinated: 0 };
  });

  logs.forEach(log => {
    if (log.evaluation_status !== 'completed') return;
    const created = new Date(log.created_date);
    for (let i = 0; i < hours.length - 1; i++) {
      if (isAfter(created, hours[i].hour) && !isAfter(created, hours[i + 1].hour)) {
        hours[i].total++;
        if (log.hallucination_verdict === 'high' || log.hallucination_verdict === 'medium') {
          hours[i].hallucinated++;
        }
      }
    }
  });

  return hours.map(h => ({
    time: h.label,
    rate: h.total > 0 ? parseFloat(((h.hallucinated / h.total) * 100).toFixed(1)) : 0,
    total: h.total,
  }));
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-xl">
      <div className="text-muted-foreground mb-1">{label}</div>
      <div className="text-primary font-medium">{payload[0].value}% hallucination rate</div>
      <div className="text-muted-foreground">{payload[0].payload.total} evals</div>
    </div>
  );
};

export default function HallucinationChart({ logs }) {
  const data = buildChartData(logs);

  return (
    <div className="bg-card border border-border rounded-lg p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="text-sm font-semibold text-foreground">Hallucination Rate</div>
          <div className="text-xs text-muted-foreground mt-0.5">Last 24 hours</div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="hsl(263,70%,60%)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="hsl(263,70%,60%)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(222,30%,15%)" />
          <XAxis dataKey="time" tick={{ fill: 'hsl(215,20%,50%)', fontSize: 10 }} tickLine={false} axisLine={false} interval={3} />
          <YAxis tick={{ fill: 'hsl(215,20%,50%)', fontSize: 10 }} tickLine={false} axisLine={false} unit="%" />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="rate" stroke="hsl(263,70%,60%)" strokeWidth={2} fill="url(#rateGrad)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}