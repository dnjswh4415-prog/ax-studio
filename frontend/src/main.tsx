import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import EntryFlow, { type EntryScreen } from './EntryFlow';
import { screens } from './screens';
const param = new URLSearchParams(window.location.search).get('screen');
const initialScreen:EntryScreen = param && param in screens ? param as EntryScreen : 'login';
createRoot(document.getElementById('root')!).render(<StrictMode><EntryFlow initialScreen={initialScreen} /></StrictMode>);
