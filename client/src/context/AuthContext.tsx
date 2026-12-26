import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  getAuthToken,
  getCurrentUser,
  registerUnauthorizedHandler,
  setAuthToken,
  type AuthSession,
  type AuthUser,
} from '../api'

type AuthContextValue = {
  user: AuthUser | null
  isCheckingAuth: boolean
  signInWithSession: (session: AuthSession) => void
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getAuthToken()))

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null)
      setIsCheckingAuth(false)
    })

    const token = getAuthToken()
    if (!token) {
      return () => {
        registerUnauthorizedHandler(null)
      }
    }

    let active = true
    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
        }
      })
      .catch(() => {
        if (active) {
          setAuthToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (active) {
          setIsCheckingAuth(false)
        }
      })

    return () => {
      active = false
      registerUnauthorizedHandler(null)
    }
  }, [])

  function signInWithSession(session: AuthSession) {
    setAuthToken(session.token)
    setUser(session.user)
    setIsCheckingAuth(false)
  }

  function signOut() {
    setAuthToken(null)
    setUser(null)
    setIsCheckingAuth(false)
  }

  return (
    <AuthContext.Provider value={{ user, isCheckingAuth, signInWithSession, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return context
}
