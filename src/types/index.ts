export interface Channel {
  id: number;
  name: string;
  isActive: boolean;
  voltage: number;
  current: number;
  sensorValue: number;
  voltageHistory: number[];
  currentHistory: number[];
  sensorHistory: number[];
}
