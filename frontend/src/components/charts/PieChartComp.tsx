import { Pie, PieChart, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = ['#1FA37A', '#E15252'];

export function PieChartComp({ matching, missing }: { matching: number; missing: number }) {
  const data = [
    { name: 'Matching skills', value: matching },
    { name: 'Missing skills', value: missing },
  ];
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Legend verticalAlign="bottom" height={24} iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}
