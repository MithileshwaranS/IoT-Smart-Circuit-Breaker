import { Power, Zap, Gauge, Battery } from "lucide-react";
import { Channel } from "../types";
import MiniChart from "./MiniChart";
import GaugeChart from "./GaugeChart";
import "../styles/channel-card.css";

interface ChannelCardProps {
  channel: Channel;
  onToggle: (id: number) => void;
}

function ChannelCard({ channel, onToggle }: ChannelCardProps) {
  return (
    <div className={`channel-card ${channel.isActive ? "active" : "inactive"}`}>
      <div className="channel-card-content">
        <div className="channel-header">
          <div className="channel-info">
            <div
              className={`channel-icon ${
                channel.isActive ? "active" : "inactive"
              }`}
            >
              <Power className="icon" />
            </div>
            <h3 className="channel-name">{channel.name}</h3>
          </div>
          <button
            onClick={() => onToggle(channel.id)}
            className={`toggle-button ${
              channel.isActive ? "active" : "inactive"
            }`}
          >
            <span
              className={`toggle-slider ${
                channel.isActive ? "active" : "inactive"
              }`}
            />
          </button>
        </div>

        <div className="metrics-grid">
          <div className="metric-card voltage">
            <div className="metric-header">
              <Zap className="icon" />
              <span className="metric-label">Voltage</span>
            </div>
            <p
              className={`metric-value ${
                channel.isActive ? "active voltage" : "inactive"
              }`}
            >
              {channel.voltage.toFixed(2)}V
            </p>
          </div>

          <div className="metric-card current">
            <div className="metric-header">
              <Battery className="icon" />
              <span className="metric-label">Current</span>
            </div>
            <p
              className={`metric-value ${
                channel.isActive ? "active current" : "inactive"
              }`}
            >
              {(channel.current * 1000).toFixed(0)}mA
            </p>
          </div>

          {/* <div className="metric-card sensor">
            <div className="metric-header">
              <Gauge className="icon" />
              <span className="metric-label">Sensor</span>
            </div>
            <p
              className={`metric-value ${
                channel.isActive ? "active sensor" : "inactive"
              }`}
            >
              {channel.sensorValue}%
            </p>
          </div> */}
        </div>

        {channel.isActive && (
          <>
            <div className="chart-section">
              <h4 className="chart-title">Voltage History</h4>
              <MiniChart data={channel.voltageHistory} color="#f59e0b" />
            </div>

            <div className="chart-section">
              <h4 className="chart-title">Current History</h4>
              <MiniChart data={channel.currentHistory} color="#a855f7" />
            </div>

            {/* <div className="chart-section">
              <h4 className="chart-title">Sensor History</h4>
              <MiniChart data={channel.sensorHistory} color="#10b981" />
            </div> */}

            {/* <div>
              <h4 className="chart-title">Sensor Gauge</h4>
              <GaugeChart value={channel.sensorValue} />
            </div> */}
          </>
        )}

        {!channel.isActive && (
          <div className="offline-message">
            <p className="offline-text">Channel is offline</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChannelCard;
