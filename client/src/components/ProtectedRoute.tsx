import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isCheckingAuth } = useAuth()
  const location = useLocation()

  if (isCheckingAuth) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#f7f8fb] px-4 text-[#302f43]">
        <p className="m-0 rounded-[11px] border border-[#e9ebf1] bg-white px-6 py-4 text-xs text-[#858697] shadow-[0_2px_6px_rgba(38,40,66,0.025)]">
          Checking staff session…
        </p>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
