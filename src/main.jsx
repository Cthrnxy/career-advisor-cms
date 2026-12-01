import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import DemoLogin from './features/auth/DemoLogin.jsx';
import './styles.css';
createRoot(document.getElementById('root')).render(<React.StrictMode><DemoLogin><App/></DemoLogin></React.StrictMode>);
