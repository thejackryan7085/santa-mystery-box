import React, { createContext, useContext, useState } from 'react';

interface AdminTimezoneContextValue {
  timeZone: string;
  setTimeZone: (tz: string) => void;
}

const AdminTimezoneContext = createContext<AdminTimezoneContextValue>({
  timeZone: 'UTC',
  setTimeZone: () => {},
});

export const AdminTimezoneProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [timeZone, setTimeZone] = useState<string>('UTC');

  return (
    <AdminTimezoneContext.Provider value={{ timeZone, setTimeZone }}>
      {children}
    </AdminTimezoneContext.Provider>
  );
};

export function useAdminTimezone(): AdminTimezoneContextValue {
  return useContext(AdminTimezoneContext);
}
