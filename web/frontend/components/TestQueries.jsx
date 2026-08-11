import React from 'react';
import { useAuthenticatedFetch } from '../hooks';

const TestQueries = () => {
  const fetch = useAuthenticatedFetch();
  const fetchData = async () => {
    try {
      const response = await fetch('/api/discounts');
      console.log(await response.json());
    } catch (err) {
      console.log('testqueries err:', err);
    }
  };

  // fetchData();

  return <div>TestQueries</div>;
};

export default TestQueries;
