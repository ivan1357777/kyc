import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export default function TwitterCallback() {
  const [params] = useSearchParams();
  const navigate  = useNavigate();

  useEffect(() => {
    const userId       = params.get('userId');
    const encryptedKey = params.get('encryptedKey');

    if (userId && encryptedKey) {
      localStorage.setItem('userId', userId);
      localStorage.setItem('expectedSecurityKey', encryptedKey);
      localStorage.setItem('isLoggedIn', 'true');
      navigate('/');
    } else {
      navigate('/login');
    }
  }, [params, navigate]);

  return <p>Logging you in via Twitter…</p>;
}
