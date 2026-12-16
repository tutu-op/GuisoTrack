import React from 'react';
import { IconCheck, IconAlert } from './Icons.jsx';

export default function Toast({ message, type }) {
  const esError = type === 'error';
  return (
    <div className={`toast ${esError ? 'error' : ''}`} role={esError ? 'alert' : 'status'}>
      {esError ? <IconAlert size={18} /> : <IconCheck size={18} />}
      {message}
    </div>
  );
}
