import { useEffect, useState } from 'react'
import EmployeePortal from './portals/EmployeePortal'
import EmployeeLogin from './portals/EmployeeLogin'
import AdminLogin from './portals/AdminLogin'
import AdminPortal from './portals/AdminPortal'
import { isLoggedIn, logout, fetchUserSettings } from './lib/api'
import i18n, { mapMongoLanguageToCode } from './i18n'

type View = 'employee-login' | 'employee' | 'admin-login' | 'admin'

export default function App() {
  const [view, setView] = useState<View>(isLoggedIn() ? 'employee' : 'employee-login')

  useEffect(() => {
    if (isLoggedIn()) {
      fetchUserSettings().then(settings => {
        if (settings) {
          if (settings.theme === 'LIGHT') {
            document.documentElement.setAttribute('data-theme', 'light')
          } else {
            document.documentElement.setAttribute('data-theme', 'dark')
          }
          if (settings.language) {
            i18n.changeLanguage(mapMongoLanguageToCode(settings.language))
          }
        }
      }).catch(() => {})
    } else {
      i18n.changeLanguage('en')
    }
  }, [view])

  const handleLoginSuccess = (targetView: View) => {
    fetchUserSettings().then(settings => {
      if (settings?.language) {
        i18n.changeLanguage(mapMongoLanguageToCode(settings.language))
      }
      if (settings?.theme === 'LIGHT') {
        document.documentElement.setAttribute('data-theme', 'light')
      }
    }).catch(() => {})
    setView(targetView)
  }

  const handleLogout = () => {
    logout()
    i18n.changeLanguage('en')
    setView('employee-login')
  }

  if (view === 'employee-login') {
    return <EmployeeLogin onLogin={() => handleLoginSuccess('employee')} onGoAdmin={() => setView('admin-login')} />
  }
  if (view === 'admin-login') {
    return <AdminLogin onLogin={() => handleLoginSuccess('admin')} onBack={() => setView('employee-login')} />
  }
  if (view === 'admin') {
    return <AdminPortal onLogout={handleLogout} />
  }
  return <EmployeePortal onGoAdmin={() => setView('admin-login')} onLogout={handleLogout} />
}
