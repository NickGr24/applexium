import { createRoot } from 'react-dom/client'
import '../shared/base.css'
import './atrium.css'
import Page from './Page'

createRoot(document.getElementById('root')!).render(<Page />)
