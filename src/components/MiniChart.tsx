import '../styles/charts.css';

interface MiniChartProps {
  data: number[];
  color: string;
}

function MiniChart({ data, color }: MiniChartProps) {
  if (data.length === 0) {
    return (
      <div className="mini-chart mini-chart-empty">
        <p className="mini-chart-empty-text">No data yet</p>
      </div>
    );
  }

  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;

  const pathData = data.length > 1
    ? `M 0,${100 - ((data[0] - min) / range) * 100} ${data.map((value, index) => {
        const x = (index / (data.length - 1)) * 100;
        const y = 100 - ((value - min) / range) * 100;
        return `L ${x},${y}`;
      }).join(' ')}`
    : '';

  return (
    <div className="mini-chart">
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <path
          d={`${pathData} L 100,100 L 0,100 Z`}
          fill={`url(#gradient-${color})`}
        />

        <path
          d={pathData}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />

        <circle
          cx={(data.length - 1) / (data.length - 1 || 1) * 100}
          cy={100 - ((data[data.length - 1] - min) / range) * 100}
          r="2"
          fill={color}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

export default MiniChart;
