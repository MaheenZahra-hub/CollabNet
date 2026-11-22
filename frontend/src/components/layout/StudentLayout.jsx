import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function StudentLayout() {
  const [isHidden, setIsHidden] = useState(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#F8FAFC', color: '#0F172A' }}>
      <Sidebar isHidden={isHidden} onToggle={() => setIsHidden((prev) => !prev)} />

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </div>
    </div>
  );
}