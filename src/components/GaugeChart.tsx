import '../styles/charts.css';

interface GaugeChartProps {
  value: number;
}

function GaugeChart({ value }: GaugeChartProps) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const angle = (clampedValue / 100) * 180 - 90;

  const getColor = (val: number) => {
    if (val < 30) return '#ef4444';
    if (val < 70) return '#f59e0b';
    return '#10b981';
  };

  const getColorClass = (val: number) => {
    if (val < 30) return 'low';
    if (val < 70) return 'medium';
    return 'high';
  };

  const color = getColor(clampedValue);
  const colorClass = getColorClass(clampedValue);
  const radius = 45;
  const circumference = Math.PI * radius;
  const progress = (clampedValue / 100) * circumference;

  return (
    <div className="gauge-chart">
      <div className="gauge-chart-svg">
        <svg viewBox="0 0 100 60">
          <path
            d="M 10 50 A 40 40 0 0 1 90 50"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
            strokeLinecap="round"
          />

          <path
            d="M 10 50 A 40 40 0 0 1 90 50"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />

          <line
            x1="50"
            y1="50"
            x2="50"
            y2="15"
            stroke="#334155"
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${angle} 50 50)`}
            style={{ transition: 'transform 0.5s ease' }}
          />

          <circle cx="50" cy="50" r="4" fill="#334155" />
        </svg>
      </div>

      <div className="gauge-value-container">
        <span className={`gauge-value ${colorClass}`}>
          {clampedValue}%
        </span>
      </div>
    </div>
  );
}

export default GaugeChart;
