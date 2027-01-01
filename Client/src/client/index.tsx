import React from 'react';

// Routes
import { Navigate, Route, Routes } from 'design/router';

// Partials
import { Home } from './home';

const Gargantua: React.FunctionComponent = () => {
  return (
    <Routes>
      {Home}
      <Route path='*' element={<Navigate replace to='..' />} />
    </Routes>
  );
};

export { Gargantua };
