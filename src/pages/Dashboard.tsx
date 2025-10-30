import { useState, useEffect } from "react";
import { Activity, Power, Zap, Gauge, Battery, LogOut } from "lucide-react";
import ChannelCard from "../components/ChannelCard";
import PredictionCard from "../components/PredictionCard";
import { Channel } from "../types";
import "../styles/dashboard.css";
import mqtt from "mqtt";

interface DashboardProps {
  onLogout: () => void;
}

function Dashboard({ onLogout }: DashboardProps) {
  const [channels, setChannels] = useState<Channel[]>([
    {
      id: 1,
      name: "Channel 1",
      isActive: true,
      voltage: 12.4,
      current: 2.1,
      sensorValue: 65,
      voltageHistory: [],
      currentHistory: [],
      sensorHistory: [],
    },
    {
      id: 2,
      name: "Channel 2",
      isActive: false,
      voltage: 5.2,
      current: 1.5,
      sensorValue: 42,
      voltageHistory: [],
      currentHistory: [],
      sensorHistory: [],
    },
  ]);

  const [mqttClient, setMqttClient] = useState<mqtt.MqttClient | null>(null);

  useEffect(() => {
    // Connect to MQTT broker over WebSocket
    const client = mqtt.connect("mqtt://10.146.157.200:9001", {
      clientId: "react_dashboard_" + Math.random().toString(16).slice(2, 8),
      protocol: "mqtt",
    });

    client.on("connect", () => {
      console.log("Connected to MQTT broker");
      setMqttClient(client);
      client.subscribe("home/sensor", (err) => {
        if (err) console.error("Subscribe error:", err);
      });
    });

    client.on("message", (_topic, message) => {
      try {
        const data = JSON.parse(message.toString());
        const channelId = data.channel;

        setChannels((prevChannels) =>
          prevChannels.map((ch) => {
            if (ch.id !== channelId) return ch;

            // Update isActive based on status from server
            const isActive = data.status === "off";

            // Take numeric values from the payload
            const newVoltage =
              typeof data.voltage === "number" ? data.voltage : ch.voltage;
            const newCurrent =
              typeof data.current === "number" ? data.current : ch.current;

            // Calculate sensor value as a percentage based on voltage
            const newSensorValue = Math.round(
              (newVoltage /
                (ch.id === 1 ? 12 : ch.id === 2 ? 5 : ch.id === 4 ? 24 : 1)) *
                100
            );

            // Update histories if channel is active
            const newVoltageHistory = isActive
              ? [...ch.voltageHistory, newVoltage].slice(-20)
              : ch.voltageHistory;
            const newCurrentHistory = isActive
              ? [...ch.currentHistory, newCurrent].slice(-20)
              : ch.currentHistory;
            const newSensorHistory = isActive
              ? [...ch.sensorHistory, newSensorValue].slice(-20)
              : ch.sensorHistory;

            return {
              ...ch,
              isActive,
              voltage: newVoltage,
              current: newCurrent,
              sensorValue: newSensorValue,
              voltageHistory: newVoltageHistory,
              currentHistory: newCurrentHistory,
              sensorHistory: newSensorHistory,
            };
          })
        );
      } catch (err) {
        console.warn("Invalid MQTT message:", message.toString());
      }
    });

    return () => {
      client.end();
    };
  }, []);

  const toggleChannel = (id: number) => {
    const channel = channels.find((ch) => ch.id === id);
    if (!channel || !mqttClient) return;

    const newState = !channel.isActive;
    const msg = newState ? "off" : "on";

    // 🟢 Publish directly to ESP32’s subscribed topic
    mqttClient.publish("home/relay", msg, { qos: 1 }, (err) => {
      if (err) console.error("MQTT publish failed:", err);
      else console.log(`Published '${msg}' to home/relay`);
    });

    // Local UI update (optional visual feedback)
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id === id
          ? { ...ch, isActive: newState, voltage: 0, current: 0 }
          : ch
      )
    );
  };

  const activeChannels = channels.filter((c) => c.isActive).length;
  const avgVoltage =
    channels.reduce((sum, c) => sum + (c.isActive ? c.voltage : 0), 0) /
    (activeChannels || 1);
  const avgCurrent =
    channels.reduce((sum, c) => sum + (c.isActive ? c.current : 0), 0) /
    (activeChannels || 1);
  const avgSensor =
    channels.reduce((sum, c) => sum + (c.isActive ? c.sensorValue : 0), 0) /
    (activeChannels || 1);

  const [activeTab, setActiveTab] = useState<"overview" | "prediction">(
    "overview"
  );

  return (
    <div className="dashboard-container">
      <div className="dashboard-wrapper">
        <header className="dashboard-header">
          <div className="header-top">
            <div className="header-title-section">
              <div className="logo-container">
                <Activity className="logo-icon" />
              </div>
              {/* <div>
                <h1 className="dashboard-title">Sensor Dashboard</h1>
                <p className="dashboard-subtitle">
                  Real-time monitoring system
                </p>
              </div> */}
            </div>
            <div className="header-controls">
              <div className="live-indicator">
                <div className="live-dot"></div>
                <span className="live-text">Live</span>
              </div>
              <button onClick={onLogout} className="logout-button">
                <LogOut className="logout-icon" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          <div className="stats-grid">
            <div className="stat-card stat-card-hover">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Active Channels</p>
                  <p className="stat-value">{activeChannels}</p>
                </div>
                <div className="stat-icon stat-icon-blue">
                  <Power className="icon" />
                </div>
              </div>
            </div>

            <div className="stat-card stat-card-hover">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Avg Voltage</p>
                  <p className="stat-value">{avgVoltage.toFixed(1)}V</p>
                </div>
                <div className="stat-icon stat-icon-amber">
                  <Zap className="icon" />
                </div>
              </div>
            </div>

            <div className="stat-card stat-card-hover">
              <div className="stat-content">
                <div>
                  <p className="stat-label">Avg Current</p>
                  <p className="stat-value">
                    {(avgCurrent * 1000).toFixed(0)}mA
                  </p>
                </div>
                <div className="stat-icon stat-icon-purple">
                  <Battery className="icon" />
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Tabs: Overview (channels) / Prediction */}
        <div className="dashboard-tabs">
          <nav className="tabs">
            <button
              className={`tab ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              Overview
            </button>
            <button
              className={`tab ${activeTab === "prediction" ? "active" : ""}`}
              onClick={() => setActiveTab("prediction")}
            >
              Prediction
            </button>
          </nav>

          <div className="tab-content">
            {activeTab === "overview" && (
              <div className="channels-grid">
                {channels.map((channel) => (
                  <ChannelCard
                    key={channel.id}
                    channel={channel}
                    onToggle={toggleChannel}
                  />
                ))}
              </div>
            )}

            {activeTab === "prediction" && (
              <div className="prediction-tab">
                <PredictionCard />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
