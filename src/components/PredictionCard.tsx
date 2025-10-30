import { useEffect, useState } from "react";
import mqtt from "mqtt";

interface Prediction {
  prediction: boolean;
  latest_voltage: number;
  threshold: number;
  steps_ahead?: number;
  timestamp?: string;
}

function tryParsePayload(raw: string): Prediction | null {
  // Try JSON.parse first
  try {
    const obj = JSON.parse(raw);
    return {
      prediction: Boolean(obj.prediction),
      latest_voltage: Number(
        obj.latest_voltage ?? obj.latestVoltage ?? obj.latest_voltage
      ),
      threshold: Number(obj.threshold ?? 0),
      steps_ahead: obj.steps_ahead ?? obj.stepsAhead ?? undefined,
      timestamp: obj.timestamp ?? undefined,
    } as Prediction;
  } catch (e) {
    // Try to recover from Python-style dict: replace single quotes with double quotes
    try {
      const cleaned = raw
        .replace(/\bNone\b/g, "null")
        .replace(/\bTrue\b/g, "true")
        .replace(/\bFalse\b/g, "false")
        .replace(/'/g, '"');
      const obj = JSON.parse(cleaned);
      return {
        prediction: Boolean(obj.prediction),
        latest_voltage: Number(
          obj.latest_voltage ?? obj.latestVoltage ?? obj.latest_voltage
        ),
        threshold: Number(obj.threshold ?? 0),
        steps_ahead: obj.steps_ahead ?? obj.stepsAhead ?? undefined,
        timestamp: obj.timestamp ?? undefined,
      } as Prediction;
    } catch (err) {
      // As a last resort, try to extract numbers with regex
      const mPred = /'prediction'\s*:\s*(True|False|true|false)/i.exec(raw);
      const mVolt =
        /latest[_ ]?voltage'?["']?\s*[:=]\s*([0-9]+\.?[0-9]*)/i.exec(raw) ||
        /Received voltage:\s*([0-9]+\.?[0-9]*)/i.exec(raw);
      const mThresh = /threshold'?["']?\s*[:=]\s*([0-9]+\.?[0-9]*)/i.exec(raw);
      const mSteps = /steps[_ ]?ahead'?["']?\s*[:=]\s*(\d+)/i.exec(raw);
      if (mVolt) {
        return {
          prediction: mPred ? /true/i.test(mPred[1]) : false,
          latest_voltage: Number(mVolt[1]),
          threshold: mThresh ? Number(mThresh[1]) : 0,
          steps_ahead: mSteps ? Number(mSteps[1]) : undefined,
        } as Prediction;
      }
    }
  }
  return null;
}

// CSS Styles
const styles = `
.prediction-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 16px;
  padding: 24px;
  color: white;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  max-width: 400px;
  margin: 0 auto;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.prediction-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
}

.prediction-header {
  text-align: center;
  margin-bottom: 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
  padding-bottom: 16px;
}

.prediction-header h3 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.prediction-body {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.prediction-body.pred-true {
  border-left: 4px solid #4ade80;
}

.prediction-body.pred-false {
  border-left: 4px solid #f87171;
}

.prediction-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.prediction-row:last-of-type {
  border-bottom: none;
  padding-bottom: 0;
}

.prediction-row:first-of-type {
  padding-top: 0;
}

.prediction-row .label {
  font-weight: 500;
  font-size: 0.95rem;
  opacity: 0.9;
}

.prediction-row .value {
  font-weight: 600;
  font-size: 1rem;
}

.prediction-row.small {
  font-size: 0.8rem;
  opacity: 0.7;
  justify-content: center;
  margin-top: 8px;
}

.status-indicator {
  padding: 4px 12px !important;
  border-radius: 20px !important;
  font-weight: 600 !important;
  font-size: 0.9rem !important;
}

.status-yes {
  background: rgba(34, 197, 94, 0.2) !important;
  color: #bbf7d0 !important;
}

.status-no {
  background: rgba(239, 68, 68, 0.2) !important;
  color: #fecaca !important;
}

.prediction-history {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.2);
}

.prediction-history h4 {
  margin: 0 0 12px 0;
  font-size: 1rem;
  opacity: 0.9;
  text-align: center;
}

.prediction-history ul {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 150px;
  overflow-y: auto;
}

.prediction-history li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  margin-bottom: 6px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.05);
  font-size: 0.85rem;
  transition: background 0.2s ease;
}

.prediction-history li:hover {
  background: rgba(255, 255, 255, 0.1);
}

.prediction-history li.h-true {
  border-left: 3px solid rgba(34, 197, 94, 0.6);
}

.prediction-history li.h-false {
  border-left: 3px solid rgba(239, 68, 68, 0.6);
}

.h-time {
  opacity: 0.7;
  font-size: 0.8rem;
}

.h-text {
  font-weight: 500;
}

.prediction-empty {
  text-align: center;
  padding: 40px 20px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  backdrop-filter: blur(5px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  font-style: italic;
  opacity: 0.8;
  animation: pulse 2s ease-in-out infinite;
}

.prediction-history ul::-webkit-scrollbar {
  width: 4px;
}

.prediction-history ul::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}

.prediction-history ul::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 2px;
}

.prediction-history ul::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.5);
}

@keyframes pulse {
  0% { opacity: 0.6; }
  50% { opacity: 1; }
  100% { opacity: 0.6; }
}

@keyframes highlight {
  0% { background: rgba(255, 255, 255, 0.2); }
  100% { background: rgba(255, 255, 255, 0.1); }
}

.prediction-body {
  animation: highlight 1s ease-out;
}

@media (max-width: 480px) {
  .prediction-card {
    margin: 12px;
    padding: 20px;
    border-radius: 12px;
  }
  
  .prediction-body {
    padding: 16px;
  }
  
  .prediction-row {
    padding: 10px 0;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  
  .prediction-row .value {
    align-self: flex-end;
  }
  
  .prediction-history li {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
  
  .h-text {
    align-self: flex-end;
  }
}
`;

// Inject styles
const styleSheet = document.createElement("style");
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);

export default function PredictionCard() {
  const [latest, setLatest] = useState<Prediction | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);

  useEffect(() => {
    const client = mqtt.connect("mqtt://10.146.157.200:9001", {
      clientId: "prediction_widget_" + Math.random().toString(16).slice(2, 8),
      protocol: "mqtt",
    });

    client.on("connect", () => {
      client.subscribe("home/sensor/prediction", (err) => {
        if (err) console.error("Prediction subscription failed", err);
      });
    });

    client.on("message", (_topic, message) => {
      const text = message.toString();
      const parsed = tryParsePayload(text);
      if (parsed) {
        const enriched = {
          ...parsed,
          timestamp: new Date().toLocaleTimeString(),
        } as Prediction;
        setLatest(enriched);
        setHistory((h) => [enriched, ...h].slice(0, 8));
      }
    });

    return () => {
      try {
        client.end();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  return (
    <div className="prediction-card">
      <div className="prediction-header">
        <h3>Prediction</h3>
      </div>

      {latest ? (
        <div
          className={`prediction-body ${
            latest.prediction ? "pred-true" : "pred-false"
          }`}
        >
          <div className="prediction-row">
            <span className="label">Will cross threshold?</span>
            <span
              className={`value status-indicator ${
                latest.prediction ? "status-yes" : "status-no"
              }`}
            >
              {latest.prediction ? "Yes" : "No"}
            </span>
          </div>

          <div className="prediction-row">
            <span className="label">Latest Voltage</span>
            <span className="value">{latest.latest_voltage.toFixed(3)} V</span>
          </div>

          <div className="prediction-row">
            <span className="label">Threshold</span>
            <span className="value">{latest.threshold.toFixed(2)} V</span>
          </div>

          {typeof latest.steps_ahead !== "undefined" && (
            <div className="prediction-row">
              <span className="label">Steps ahead</span>
              <span className="value">{latest.steps_ahead}</span>
            </div>
          )}

          <div className="prediction-row small muted">
            At {latest.timestamp}
          </div>

          {history.length > 1 && (
            <div className="prediction-history">
              <h4>Recent</h4>
              <ul>
                {history.slice(0, 5).map((h, i) => (
                  <li key={i} className={h.prediction ? "h-true" : "h-false"}>
                    <span className="h-time">{h.timestamp}</span>
                    <span className="h-text">
                      {h.latest_voltage.toFixed(3)} V →{" "}
                      {h.prediction ? "Yes" : "No"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="prediction-empty">Waiting for predictions...</div>
      )}
    </div>
  );
}
