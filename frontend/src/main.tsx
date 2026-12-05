import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import Overview from './pages/Overview.tsx'
import SentenceDetail from './pages/SentenceDetail.tsx'
import SentenceList from './pages/SentenceList.tsx'
import VocabularyList from './pages/VocabularyList.tsx'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'sentences', element: <SentenceList /> },
      { path: 'sentences/:id', element: <SentenceDetail /> },
      { path: 'vocabulary', element: <VocabularyList /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
