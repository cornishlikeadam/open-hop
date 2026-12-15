import React from 'react';

export default function PhoneDisclosure({ phoneLayout, label, children }) {
  if (!phoneLayout) return children;

  return (
    <details className="phone-disclosure">
      <summary>{label}</summary>
      {children}
    </details>
  );
}
