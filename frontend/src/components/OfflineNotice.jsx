import React from 'react';
import { WifiOff } from 'lucide-react';

export default function OfflineNotice() {
  return (
    <div className="offline-banner noprint">
      <WifiOff size={16} />
      <span>You are currently offline. Running in local fallback mode. Some backend operations may be unavailable.</span>
    </div>
  );
}
