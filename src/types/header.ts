export type WebSocketConnectionStatus = 'CONNECTED' | 'RECONNECTING' | 'DISCONNECTED';

export type TimeRangeOption = '15m' | '1h' | '24h' | '7d';

export interface HeaderTelemetryState {
  ssid: string;
  subnetCidr: string;
  ipAddress: string;
  connectionStatus: WebSocketConnectionStatus;
  unreadAlertCount: number;
  firewallShieldActive: boolean;
  lastSyncTime: string | null;
}

export interface HeaderActionProps {
  onSearch?: (query: string) => void;
  onTimeRangeChange?: (range: TimeRangeOption) => void;
  onExportCSV?: () => Promise<void> | void;
  onExportPDF?: () => Promise<void> | void;
}

export interface BreadcrumbRouteMap {
  [key: string]: {
    title: string;
    breadcrumb: string;
    subtitle?: string;
  };
}
