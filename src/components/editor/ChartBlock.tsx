'use client';

import type { ChartElement } from '@/lib/types';
import {
  BarChart, Bar, PieChart, Pie, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell,
  ResponsiveContainer,
} from 'recharts';

interface Props {
  element: ChartElement;
}

export default function ChartBlock({ element }: Props) {
  const { chartType, data, config } = element;
  const colors = config.colors;

  // Get numeric keys from data (exclude 'label')
  const dataKeys = data.length > 0
    ? Object.keys(data[0]).filter(k => k !== 'label' && typeof data[0][k] === 'number')
    : [];

  const formatValue = (val: number) => {
    const prefix = config.valuePrefix || '';
    const suffix = config.valueSuffix || '';
    return `${prefix}${val.toLocaleString()}${suffix}`;
  };

  if (chartType === 'pie' || chartType === 'donut') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          {config.title && (
            <text x="50%" y={20} textAnchor="middle" fontSize={14} fontWeight="bold">
              {config.title}
            </text>
          )}
          <Pie
            data={data}
            dataKey={dataKeys[0] || 'value'}
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={chartType === 'donut' ? '40%' : 0}
            outerRadius="70%"
            label={({ label, percent }) => `${label} ${(percent * 100).toFixed(0)}%`}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          {config.showLegend && <Legend />}
          <Tooltip formatter={formatValue} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (chartType === 'line') {
    return (
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          {config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
          <XAxis dataKey="label" label={config.xAxisLabel ? { value: config.xAxisLabel, position: 'bottom' } : undefined} />
          <YAxis label={config.yAxisLabel ? { value: config.yAxisLabel, angle: -90, position: 'insideLeft' } : undefined} />
          <Tooltip formatter={formatValue} />
          {config.showLegend && <Legend />}
          {dataKeys.map((key, i) => (
            <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={2} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  // bar or stacked-bar
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
        {config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
        <XAxis dataKey="label" label={config.xAxisLabel ? { value: config.xAxisLabel, position: 'bottom' } : undefined} />
        <YAxis label={config.yAxisLabel ? { value: config.yAxisLabel, angle: -90, position: 'insideLeft' } : undefined} />
        <Tooltip formatter={formatValue} />
        {config.showLegend && <Legend />}
        {dataKeys.map((key, i) => (
          <Bar
            key={key}
            dataKey={key}
            fill={colors[i % colors.length]}
            stackId={chartType === 'stacked-bar' ? 'stack' : undefined}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
